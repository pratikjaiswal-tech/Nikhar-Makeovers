import { useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { backend, ordered, refresh, type Content, type Row } from "../lib/data";
import { useAction, useDirty, Thumb, Field } from "./ui";
function SortRow({
  item,
  index,
  count,
  move,
}: {
  item: Row;
  index: number;
  count: number;
  move: (a: number, b: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: item.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        {...attributes}
        {...listeners}
        className="grip"
        aria-label={"Drag " + item.title_en}
      >
        ⠿
      </button>
      <Thumb item={item} />
      <strong>{item.title_en}</strong>
      <span>{item.status}</span>
      <div className="toolbar">
        <button disabled={!index} onClick={() => move(index, 0)}>
          Top
        </button>
        <button disabled={!index} onClick={() => move(index, index - 1)}>
          Up
        </button>
        <button
          disabled={index === count - 1}
          onClick={() => move(index, index + 1)}
        >
          Down
        </button>
        <button
          disabled={index === count - 1}
          onClick={() => move(index, count - 1)}
        >
          Bottom
        </button>
        <input
          aria-label={"Position of " + item.title_en}
          type="number"
          min={1}
          max={count}
          key={index}
          defaultValue={index + 1}
          onBlur={(e) => {
            const n = Number(e.target.value);
            if (Number.isInteger(n) && n >= 1 && n <= count) move(index, n - 1);
            else e.target.value = String(index + 1);
          }}
        />
      </div>
    </li>
  );
}
function ContextEditor({ c, scope, onDirty }: { c: Content; scope: string; onDirty:(value:boolean)=>void }) {
  const original = () => ordered(c, scope).map((r) => r.id) as string[];
  const snapshot = () =>
    c.media_orderings
      .filter((r) => r.scope_identifier === scope)
      .sort((a, b) => a.sort_position - b.sort_position)
      .map((r) => r.media_id) as string[];
  const [expected, setExpected] = useState(snapshot),
    [ids, setIds] = useState(original),
    [preview, setPreview] = useState(false),
    [dirty, setDirty] = useState(false),
    a = useAction();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const rows = new Map(c.media_items.map((r) => [r.id, r])),
    cat = c.media_categories.find((r) => r.id === scope);
  useDirty(dirty);
  useEffect(()=>{onDirty(dirty)},[dirty,onDirty]);
  useEffect(()=>{
    if(!dirty){setIds(original());setExpected(snapshot())}
  },[c,scope,dirty]);
  function edit(next: string[]) {
    setIds(next);
    setDirty(true);
    setPreview(false);
  }
  function move(from: number, to: number) {
    if (from !== to && from >= 0 && to >= 0) edit(arrayMove(ids, from, to));
  }
  function reset() {
    setExpected(snapshot());
    setIds(original());
    setDirty(false);
    setPreview(false);
  }
  function dateSort(desc: boolean) {
    edit(
      [...ids].sort(
        (a, b) =>
          String(rows.get(a)?.created_at).localeCompare(
            String(rows.get(b)?.created_at),
          ) * (desc ? -1 : 1) || a.localeCompare(b),
      ),
    );
  }
  async function save() {
    const r = await backend().rpc("save_order", {
      p_scope: scope,
      p_expected: expected,
      p_ids: ids,
    });
    if (r.error) throw r.error;
    setExpected(ids);
    setDirty(false);
    await refresh();
  }
  return (
    <>
      <p>
        {cat
          ? cat.custom_order
            ? "This category has its own saved order."
            : "This category inherits global order. Save a sequence to customise it."
          : "The gallery follows this saved sequence."}
      </p>
      <div className="toolbar">
        <button onClick={() => dateSort(true)}>Sort by newest</button>
        <button onClick={() => dateSort(false)}>Sort by oldest</button>
        <button onClick={() => dateSort(false)}>Reset to default</button>
        {cat?.custom_order && (
          <button
            onClick={() =>
              void a.run(async () => {
                if (!confirm("Use global gallery order for this category?"))
                  return;
                const r = await backend()
                  .from("media_categories")
                  .update({ custom_order: false })
                  .eq("id", cat.id)
                  .eq("updated_at", cat.updated_at)
                  .select()
                  .single();
                if (r.error) throw r.error;
                await refresh();
                setIds(
                  [...ordered(c, "photo"), ...ordered(c, "video")]
                    .filter((r) => r.category_id === cat.id)
                    .map((r) => r.id),
                );
                setDirty(false);
              }, "")
            }
          >
            Inherit global order
          </button>
        )}
        <button onClick={() => setPreview(!preview)}>
          {preview ? "Return to editing" : "Preview order"}
        </button>
      </div>
      {!ids.length && <p>No media in this sequence.</p>}
      {preview ? (
        <div className="media-grid">
          {ids
            .map((id) => rows.get(id))
            .filter(
              (v): v is Row =>
                !!v &&
                v.status === "published" &&
                c.media_categories.some(
                  (k) => k.id === v.category_id && k.is_active,
                ),
            )
            .map((r) => (
              <figure key={r.id}>
                <Thumb item={r} />
                <figcaption>{r.title_en}</figcaption>
              </figure>
            ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={({ active, over }) => {
            if (over)
              move(
                ids.indexOf(String(active.id)),
                ids.indexOf(String(over.id)),
              );
          }}
        >
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <ol className="order-list">
              {ids.map(
                (id, index) =>
                  rows.has(id) && (
                    <SortRow
                      key={id}
                      item={rows.get(id)!}
                      index={index}
                      count={ids.length}
                      move={move}
                    />
                  ),
              )}
            </ol>
          </SortableContext>
        </DndContext>
      )}
      {a.notice}
      <div className="toolbar">
        <button
          className="primary"
          disabled={!dirty || a.busy}
          onClick={() => void a.run(save, "Display order saved.")}
        >
          Save changes
        </button>
        <button
          onClick={() =>
            void a.run(async () => {
              await refresh();
              reset();
            }, "")
          }
        >
          Cancel changes
        </button>
      </div>
    </>
  );
}
export default function Ordering({ c }: { c: Content }) {
  const [scope, setScope] = useState("photo");
  const [dirty,setDirty]=useState(false);
  return (
    <>
      <h1>Display order</h1>
      <section className="panel">
        <Field label="Ordering context">
          <select value={scope} onChange={(e) => {if(!dirty||confirm("Discard unsaved changes to this sequence?"))setScope(e.target.value)}}>
            <option value="photo">Global photo gallery</option>
            <option value="video">Global video gallery</option>
            <option value="featured">Featured homepage media</option>
            {c.media_categories.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name_en}
              </option>
            ))}
          </select>
        </Field>
        <ContextEditor key={scope} scope={scope} c={c} onDirty={setDirty}/>
      </section>
    </>
  );
}
