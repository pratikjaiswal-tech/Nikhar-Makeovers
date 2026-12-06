import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const owner = '00000000-0000-4000-8000-000000000001'
const visitor = '00000000-0000-4000-8000-000000000002'
const category = '00000000-0000-4000-8000-000000000010'
const database = new PGlite()
const testDir = new URL('./', import.meta.url)
const migrations = new URL('../supabase/migrations/', import.meta.url)
type Access = 'anon' | 'authenticated'

async function as(role: Access, identity = '', aal = 'aal1') {
  await database.exec('reset role')
  await database.query("select set_config('request.jwt.claim.sub', $1, true)", [identity])
  await database.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({sub: identity, role, aal})])
  await database.exec(`set local role ${role}`)
}

async function addPhotos(quantity: number) {
  await database.query("insert into media_categories(id,name_en,slug,media_type) values ($1,'Test photos','qa-photos','photo')",[category])
  const ids: string[] = []
  for (let i = 0; i < quantity; i++) {
    const id = crypto.randomUUID()
    const path = `photos/${category}/${id}.webp`
    await database.query("insert into storage.objects(bucket_id,name) values ('gallery-images',$1)",[path])
    await database.query(`insert into media_items(id,media_type,category_id,title_en,storage_path,status,is_featured)
      values ($1,'photo',$2,$3,$4,'published',true)`, [id,category,`Test look ${i + 1}`,path])
    ids.push(id)
  }
  return ids
}

async function order(scope: string) {
  const {rows} = await database.query<{media_id:string}>('select media_id from media_orderings where scope_identifier=$1 order by sort_position',[scope])
  return rows.map(row => row.media_id)
}

async function reorder(scope: string, expected: string[], next: string[]) {
  await database.query('select save_order($1,$2::uuid[],$3::uuid[])', [scope,expected,next])
}

async function expectSqlError(work: () => Promise<unknown>, code:string) {
  await database.exec('savepoint expected_failure')
  try { await expect(work()).rejects.toMatchObject({code}) }
  finally { await database.exec('rollback to expected_failure; release expected_failure') }
}

// RLS can reject a command (42501) or filter all eligible rows. A constraint or
// malformed SQL error is a test failure, never proof of denied authorization.
async function expectNoAccess(command: string, params: unknown[] = []) {
  await database.exec('savepoint access_check')
  let result
  let code: string | undefined
  try {
    result = await database.query(command, params)
  } catch (error) {
    code = (error as { code: string }).code
  } finally {
    await database.exec('rollback to access_check; release access_check')
  }
  if (code) expect(code).toBe('42501')
  else {
    expect(result?.affectedRows ?? 0).toBe(0)
    expect(result?.rows).toHaveLength(0)
  }
}

beforeAll(async () => {
  await database.exec(await readFile(new URL('db-supabase-fixture.sql', testDir), 'utf8'))
  const files = (await readdir(migrations)).filter(file => file.endsWith('.sql')).sort()
  expect(files.length).toBeGreaterThan(0)
  for (const file of files) await database.exec(await readFile(new URL(file, migrations), 'utf8'))
  await database.exec(await readFile(new URL('../supabase/seed.sql', testDir), 'utf8'))
  await database.query('insert into auth.users(id,email) values ($1,$2), ($3,$4)', [owner, 'owner@example.invalid', visitor, 'visitor@example.invalid'])
  await database.query("insert into public.admin_profiles(user_id,display_name,role,active) values ($1,'Test owner','admin',true)", [owner])
}, 120_000)

beforeEach(async () => { await database.exec('begin') })
afterEach(async () => { await database.exec('rollback') })
afterAll(async () => { await database.close() })

describe('generated PostgreSQL schema under Supabase database roles', () => {
  it('seeds exactly 168 inquiry-priced services with Hindi labels and preserves edits on reseed', async () => {
    const count = await database.query(`select count(*)::int as total,
      count(*) filter (where pricing_type='inquiry' and price is null and minimum_price is null
      and maximum_price is null and coalesce(name_hi,'') <> '')::int as translated_inquiries from services`)
    expect(count.rows).toEqual([{ total:168, translated_inquiries:168 }])
    const {rows} = await database.query<{ id:string }>('select id from services order by id limit 1')
    await database.query("update services set name_en='Owner edit' where id=$1", [rows[0].id])
    // The surrounding test transaction owns commit/rollback here.
    const seed = (await readFile(new URL('../supabase/seed.sql', testDir), 'utf8')).replace(/^\s*(begin|commit);\s*$/gmi,'')
    await database.exec(seed)
    expect((await database.query('select name_en from services where id=$1',[rows[0].id])).rows).toEqual([{name_en:'Owner edit'}])
    expect((await database.query('select count(*)::int as n from services')).rows).toEqual([{n:168}])
  })
  it('puts all public application tables under RLS and all four buckets in private mode', async () => {
    const tables = await database.query<{relname: string; relrowsecurity: boolean}>(`
      select relname, relrowsecurity from pg_class join pg_namespace on pg_namespace.oid=relnamespace
      where nspname='public' and relkind='r'`)
    expect(tables.rows.length).toBeGreaterThanOrEqual(9)
    expect(tables.rows.filter(row => !row.relrowsecurity)).toEqual([])
    const buckets = await database.query('select id, public from storage.buckets order by id')
    expect(buckets.rows).toEqual(['gallery-images', 'portfolio-videos', 'video-thumbnails', 'website-assets'].map(id => ({id, public:false})))
  })

  it('assigns a fixed search path to every application-owned security definer', async () => {
    const definitions = await database.query<{name:string; config: string[] | null}>(`
      select proname as name, proconfig as config from pg_proc
      join pg_namespace on pg_namespace.oid=pronamespace
      where nspname not in ('information_schema','auth','storage')
      and nspname not like 'pg_%' and prosecdef`)
    expect(definitions.rows.length).toBeGreaterThan(0)
    for (const fn of definitions.rows) {
      expect(fn.config?.some(value => value.startsWith('search_path=')), fn.name).toBe(true)
    }
  })

  for (const [role, identity] of [['anon',''], ['authenticated', visitor]] as const) {
    it(`${role} without a grant cannot create a role, write categories, or list/mutate objects`, async () => {
      const path = `photos/${category}/00000000-0000-4000-8000-000000000011.webp`
      await database.query("insert into storage.objects(bucket_id,name) values ('gallery-images',$1)", [path])
      await as(role, identity)
      await expectNoAccess('select * from public.admin_profiles where user_id=$1', [owner])
      await expectNoAccess("insert into public.admin_profiles(user_id,display_name,role,active) values ($1,'Unassigned','admin',true) returning user_id", [visitor])
      await expectNoAccess("insert into public.media_categories(name_en,slug,media_type) values ('Unauthorized','test-denied','photo') returning id")
      await expectNoAccess('select * from storage.objects where name=$1', [path])
      await expectNoAccess("insert into storage.objects(bucket_id,name) values ('gallery-images',$1) returning id", [path.replace('.webp','a.webp')])
      await expectNoAccess('delete from storage.objects where name=$1 returning id', [path])
    })

    it(`${role} without a grant cannot change published records, prices, saved order, or logs`, async () => {
      await as('authenticated',owner)
      const [id] = await addPhotos(1)
      await as(role,identity)
      await expectNoAccess('delete from media_items where id=$1 returning id',[id])
      await expectNoAccess("update media_items set title_en='Not allowed' where id=$1 returning id",[id])
      await expectNoAccess("update services set pricing_type='fixed',price=20 where id=(select id from services limit 1) returning id")
      await expectNoAccess("update media_orderings set sort_position=5 where media_id=$1 returning id",[id])
      await expectNoAccess("select save_order('photo',$1::uuid[],$1::uuid[])",[[id]])
      await expectNoAccess('select * from audit_logs where admin_user_id=$1',[owner])
      await expectNoAccess("insert into audit_logs(action_type,entity_type) values ('invented','media_items') returning id")
    })
  }

  it('respects role deactivation and requires the second factor after MFA enrollment', async () => {
    await database.query("insert into auth.mfa_factors(user_id,status) values ($1,'verified')",[owner])
    await as('authenticated',owner)
    expect((await database.query('select is_admin() as allowed')).rows).toEqual([{allowed:false}])
    await as('authenticated',owner,'aal2')
    expect((await database.query('select is_admin() as allowed')).rows).toEqual([{allowed:true}])
    await database.exec('reset role')
    await database.query('update admin_profiles set active=false where user_id=$1',[owner])
    await as('authenticated',owner,'aal2')
    expect((await database.query('select is_admin() as allowed')).rows).toEqual([{allowed:false}])
  })

  it('reveals only published photos in active categories, including ordering lookups', async () => {
    await as('authenticated',owner)
    const [published,draft,archived] = await addPhotos(3)
    await database.query("update media_items set status='draft' where id=$1",[draft])
    await database.query("update media_items set status='archived' where id=$1",[archived])
    await as('anon')
    expect((await database.query('select id from media_items')).rows).toEqual([{id:published}])
    expect(await order('featured')).toEqual([published])
    await as('authenticated',owner)
    expect(await order('featured')).toHaveLength(3)
    await database.query('update media_categories set is_active=false where id=$1',[category])
    await as('anon')
    expect((await database.query('select id from media_items')).rows).toEqual([])
    expect(await order('featured')).toEqual([])
  })

  it('moves the fifth photo to first atomically, rejects stale or duplicate input and keeps scopes independent', async () => {
    await as('authenticated',owner)
    const original = await addPhotos(5)
    const fifthFirst = [original[4],...original.slice(0,4)]
    await reorder('photo',original,fifthFirst)
    await expectSqlError(() => reorder('photo',original,original),'40001')
    await expectSqlError(() => reorder('photo',fifthFirst,Array(5).fill(original[0])),'P0001')
    expect(await order('photo')).toEqual(fifthFirst)
    expect(await order('featured')).toEqual(original)
    expect(await order(category)).toEqual(original)
    await reorder(category,original,[...original].reverse())
    expect((await database.query('select custom_order from media_categories where id=$1',[category])).rows).toEqual([{custom_order:true}])
    await as('anon')
    expect(await order('photo')).toEqual(fifthFirst)
    expect(await order(category)).toEqual([...original].reverse())
  })

  it('preserves order on replacement, queues the previous object, and protects referenced media', async () => {
    await as('authenticated',owner)
    const [id,second] = await addPhotos(2)
    const replacement = `photos/${category}/${crypto.randomUUID()}.webp`
    await database.query("insert into storage.objects(bucket_id,name) values ('gallery-images',$1)",[replacement])
    await database.query('update media_items set storage_path=$2 where id=$1',[id,replacement])
    await database.query('update media_categories set cover_media_id=$1 where id=$2',[id,category])
    await expectSqlError(() => database.query('delete from media_items where id=$1',[id]),'23503')
    await expectSqlError(() => database.query('delete from media_categories where id=$1',[category]),'23503')
    await as('anon')
    expect(await order('photo')).toEqual([id,second])
    expect((await database.query('select storage_path,title_en from media_items where id=$1',[id])).rows).toEqual([{storage_path:replacement,title_en:'Test look 1'}])
    await database.exec('reset role')
    expect((await database.query('select path from studio_private.cleanup_queue')).rows).toEqual([{path:`photos/${category}/${id}.webp`}])
  })

  it('publishes a changed price and bridal package and records the actor on pricing changes', async () => {
    await as('authenticated',owner)
    const {rows:[service]} = await database.query<{id:string}>('select id from services order by id limit 1')
    await database.query("update services set pricing_type='fixed',price=125 where id=$1",[service.id])
    const {rows:[pkg]} = await database.query<{id:string}>("insert into bridal_packages(name_en,is_active,inclusions) values ('Test package',false,array['Consultation']) returning id")
    await as('anon')
    expect((await database.query('select id from bridal_packages where id=$1',[pkg.id])).rows).toEqual([])
    await as('authenticated',owner)
    await database.query('update bridal_packages set is_active=true where id=$1',[pkg.id])
    expect((await database.query("select admin_user_id from audit_logs where entity_id=$1 and action_type='price changed'",[service.id])).rows).toEqual([{admin_user_id:owner}])
    await expectNoAccess("insert into audit_logs(action_type,entity_type) values ('invented','services') returning id")
    await as('anon')
    expect((await database.query('select price::int,pricing_type from services where id=$1',[service.id])).rows).toEqual([{price:125,pricing_type:'fixed'}])
    expect((await database.query('select inclusions from bridal_packages where id=$1',[pkg.id])).rows).toEqual([{inclusions:['Consultation']}])
  })

  it('prevents unsupported storage names for authorized owners', async () => {
    await as('authenticated',owner)
    await expectNoAccess("insert into storage.objects(bucket_id,name) values ('gallery-images',$1) returning id",[`photos/${category}/image.svg`])
    await expectNoAccess("insert into storage.objects(bucket_id,name) values ('gallery-images',$1) returning id",[`photos/${category}/../image.webp`])
  })

  it('saves new media and its requested position together, then rejects edits against old versions', async () => {
    await as('authenticated',owner)
    const original = await addPhotos(2)
    const path = `photos/${category}/${crypto.randomUUID()}.webp`
    await database.query("insert into storage.objects(bucket_id,name) values ('gallery-images',$1)",[path])
    const metadata = {media_type:'photo',category_id:category,title_en:'Newest',source_type:'upload',storage_path:path,status:'published',is_featured:true}
    const request=crypto.randomUUID()
    const save=()=>database.query<{id:string}>('select save_media_once($1,null,$2::jsonb,null,1) as id',[request,JSON.stringify(metadata)])
    const {rows:[saved]} = await save()
    expect((await save()).rows[0].id).toBe(saved.id)
    expect(await order('photo')).toEqual([saved.id,...original])
    const {rows:[before]} = await database.query<{version:string}>('select updated_at::text as version from media_items where id=$1',[saved.id])
    await database.query("select save_media($1,'{\"title_en\":\"Edited\"}',$2,null)",[saved.id,before.version])
    await expectSqlError(() => database.query("select save_media($1,'{\"title_en\":\"Stale\"}',$2,3)",[saved.id,before.version]),'40001')
    await as('anon')
    expect((await database.query('select title_en from media_items where id=$1',[saved.id])).rows).toEqual([{title_en:'Edited'}])
    expect(await order('photo')).toEqual([saved.id,...original])
  })

  it('restricts orphan reconciliation to the service role and protects recent or referenced objects', async () => {
    await as('authenticated',owner)
    const [id] = await addPhotos(1)
    const old = `photos/${category}/${crypto.randomUUID()}.webp`
    const young = `photos/${category}/${crypto.randomUUID()}.webp`
    await database.query("insert into storage.objects(bucket_id,name,created_at) values ('gallery-images',$1,now()-interval '3 days'),('gallery-images',$2,now())",[old,young])
    await expectNoAccess('select * from claim_orphans()')
    await expectNoAccess("select finish_cleanup('gallery-images',$1::text[])",[[old]])
    await database.exec('reset role; set local role service_role')
    expect((await database.query('select bucket,path from claim_orphans()')).rows).toEqual([{bucket:'gallery-images',path:old}])
    await database.query("select finish_cleanup('gallery-images',$1::text[])",[[old]])
    expect((await database.query('select * from claim_orphans()')).rows).toEqual([])
    await as('authenticated',owner)
    await expectSqlError(() => database.query('update media_items set storage_path=$2 where id=$1',[id,old]),'P0001')
  })
})
