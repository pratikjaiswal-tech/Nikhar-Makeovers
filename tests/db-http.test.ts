import { randomBytes, randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'

// Opt-in smoke test for a disposable local Supabase stack with media-url served.
// Every managed record uses fresh IDs. No permanent account password is needed.
const enabled = process.env.NIKHAR_TEST_LOCAL_SUPABASE === '1'
const origin = 'http://127.0.0.1:54321'

describe.skipIf(!enabled)('local Supabase HTTP stack', () => {
  it('enforces ownership and publication across Auth, PostgREST, Storage and the signer', async () => {
    const publicKey = process.env.NIKHAR_TEST_PUBLISHABLE_KEY
    const privilegedKey = process.env.NIKHAR_TEST_SERVICE_ROLE_KEY
    if (!publicKey || !privilegedKey) throw new Error('Set both local-only test keys before running the HTTP test.')
    const options = {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}
    const service = createClient(origin,privilegedKey,options)
    const publicClient = createClient(origin,publicKey,options)
    const owner = createClient(origin,publicKey,options)
    const member = createClient(origin,publicKey,options)
    const password = randomBytes(24).toString('base64url') + '6a!'
    const tag = randomUUID()
    const category = randomUUID(), media = randomUUID()
    const path = `photos/${category}/${media}.png`
    const users:string[] = []
    const objects:string[] = []

    async function signMedia() {
      return fetch(origin+'/functions/v1/media-url',{
        method:'POST',headers:{apikey:publicKey!, 'Content-Type':'application/json'},
        body:JSON.stringify({id:media,thumbnail:false}),
      })
    }
    try {
      for (const [kind,client] of [['owner',owner],['member',member]] as const) {
        const email = `${kind}-${tag}@example.invalid`
        const created = await service.auth.admin.createUser({email,password,email_confirm:true})
        expect(created.error?.code).toBeUndefined()
        const id = created.data.user!.id
        users.push(id)
        const bad = await client.auth.signInWithPassword({email,password:password+'wrong'})
        expect(bad.error).toBeTruthy()
        const loggedIn = await client.auth.signInWithPassword({email,password})
        expect(loggedIn.error?.code).toBeUndefined()
        if (kind === 'owner') {
          const grant = await service.from('admin_profiles').insert({user_id:id,display_name:'Isolated QA',role:'admin',active:true})
          expect(grant.error?.code).toBeUndefined()
        }
      }

      expect((await owner.rpc('is_admin')).data).toBe(true)
      expect((await member.rpc('is_admin')).data).toBe(false)
      const selfGrant = await member.from('admin_profiles').insert({user_id:users[1],role:'admin',active:true})
      expect(selfGrant.error?.code).toBe('42501')
      const added = await owner.from('media_categories').insert({id:category,name_en:'QA category',slug:'qa-'+tag,media_type:'photo'})
      expect(added.error?.code).toBeUndefined()
      const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jMZkAAAAASUVORK5CYII=','base64')
      const uploaded = await owner.storage.from('gallery-images').upload(path,image,{contentType:'image/png'})
      expect(uploaded.error).toBeNull()
      objects.push(path)
      const inserted = await owner.from('media_items').insert({id:media,media_type:'photo',category_id:category,title_en:'Isolated test',status:'draft',storage_path:path,mime_type:'image/png'})
      expect(inserted.error?.code).toBeUndefined()

      for (const client of [publicClient,member]) {
        const read = await client.from('media_items').select('id').eq('id',media)
        expect(read.error?.code).toBeUndefined()
        expect(read.data).toEqual([])
        const direct = await client.storage.from('gallery-images').createSignedUrl(path,60)
        expect(direct.error).toBeTruthy()
        const order = await client.rpc('save_order',{p_scope:category,p_expected:[media],p_ids:[media]})
        expect(order.error?.code).toBe('42501')
        const denied = await client.from('media_items').update({title_en:'Unassigned'}).eq('id',media).select('id')
        expect(Boolean(denied.error) || denied.data?.length === 0).toBe(true)
      }
      expect((await signMedia()).status).toBe(404)
      const published = await owner.from('media_items').update({status:'published'}).eq('id',media)
      expect(published.error?.code).toBeUndefined()
      const row = await publicClient.from('media_items').select('title_en').eq('id',media).single()
      expect(row.data?.title_en).toBe('Isolated test')
      const signed = await signMedia()
      expect(signed.status).toBe(200)
      const {url} = await signed.json() as {url:string}
      const bytes = await fetch(url)
      expect(bytes.status).toBe(200)
      expect(Buffer.from(await bytes.arrayBuffer()).equals(image)).toBe(true)
      const archived = await owner.from('media_items').update({status:'archived'}).eq('id',media)
      expect(archived.error?.code).toBeUndefined()
      expect((await signMedia()).status).toBe(404)
      expect((await owner.auth.signOut()).error).toBeNull()
      expect((await owner.auth.getSession()).data.session).toBeNull()
    } finally {
      const clean = await service.from('media_items').delete().eq('id',media)
      const cleanCategory = await service.from('media_categories').delete().eq('id',category)
      const cleanObjects = objects.length ? await service.storage.from('gallery-images').remove(objects) : undefined
      const cleanUsers = await Promise.all(users.map(id=>service.auth.admin.deleteUser(id)))
      const failure = [clean.error,cleanCategory.error,cleanObjects?.error,...cleanUsers.map(user=>user.error)].find(Boolean)
      if (failure) throw new Error(`Test fixture cleanup failed. Inspect disposable local stack ${tag}.`)
    }
  },120_000)
})
