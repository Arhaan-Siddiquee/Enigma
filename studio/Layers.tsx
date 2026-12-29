import { useState, useMemo } from "react";
import { Editor } from "./useEditor";
import { tree, uid, moveInto, cloneNodes, N, kinds, family } from "./model";
import { Field, Pick, Color } from "./Controls";
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ChevronDown,
  ChevronRight,
  Square,
  Type,
  Frame,
  Component,
  Image as Picture,
  PenTool,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Scene } from "./Scene";
const icons = {
  Home: "M3 10L12 3L21 10V21H14V14H10V21H3Z",
  Heart: "M20 5C17 2 14 3 12 6C10 3 7 2 4 5C0 10 5 15 12 21C19 15 24 10 20 5Z",
  Search: "M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21",
  Menu: "M3 5H21M3 12H21M3 19H21",
  Plus: "M3 12H21M12 3V21",
  Check: "M3 12L9 18L21 5",
  Next: "M4 12H20M13 5L20 12L13 19",
  Close: "M4 4L20 20M20 4L4 20",
  Mail: "M2 4H22V20H2ZM2 4L12 13L22 4",
  User: "M17 7A5 5 0 1 1 7 7A5 5 0 1 1 17 7M3 22Q3 14 12 14Q21 14 21 22",
  Download: "M12 2V16M6 10L12 16L18 10M3 17V21H21V17",
  Play: "M5 3L21 12L5 21Z",
};
export function Layers({ e }: { e: Editor }) {
  const { doc, nodes, edit, go, page, select } = e;
  const [search, query] = useState(""),
    [closed, toggle] = useState<string[]>([]),
    [filter, choose] = useState("All"),
    [scroll, offset] = useState(0);
  const map = useMemo(() => tree(nodes), [nodes]);
  const match = (name: string) =>
    name.toLowerCase().includes(search.toLowerCase());
  const rows: { v: N; depth: number }[] = [];
  function visit(id: string, depth: number) {
    for (const v of [...(map.get(id) || [])].reverse()) {
      if (
        match(v.name) &&
        (filter === "All" ||
          v.kind === filter ||
          (filter === "Locked" && v.locked) ||
          (filter === "Hidden" && v.hidden))
      )
        rows.push({ v, depth });
      if (search || filter !== "All" || !closed.includes(v.id))
        visit(v.id, depth + 1);
    }
  }
  visit("root", 0);
  function addPage(duplicate = false) {
    const id = uid();
    edit((d) => {
      d.pages.push({
        id,
        name: duplicate
          ? page.name + " copy"
          : "Page " + (doc.pages.length + 1),
        guides: duplicate ? page.guides : [],
      });
      if (duplicate)
        d.nodes.push(
          ...cloneNodes(
            nodes,
            nodes.map((a) => a.id),
            0,
            id
          )
        );
    });
    go(id);
  }
  function reorder(delta: number) {
    edit((d) => {
      const i = d.pages.findIndex((v) => v.id === page.id),
        j = i + delta;
      if (j >= 0 && j < d.pages.length)
        [d.pages[i], d.pages[j]] = [d.pages[j], d.pages[i]];
    });
  }
  function drop(ev: React.DragEvent, v?: N) {
    ev.preventDefault();
    const id = ev.dataTransfer.getData("layer");
    if (!id || id === v?.id || (v && family(nodes, [id]).has(v.id))) return;
    const relative =
      (ev.clientY - ev.currentTarget.getBoundingClientRect().top) /
      ev.currentTarget.clientHeight;
    edit((d) => {
      const a = d.nodes.find((c) => c.id === id);
      if (!a || e.locked(a)) return;
      const into =
        v &&
        ["group", "frame", "section"].includes(v.kind) &&
        relative > 0.25 &&
        relative < 0.75;
      moveInto(d.nodes, a, (into ? v?.id : v?.parent) || "root");
      if (v && !into) {
        const list = d.nodes
          .filter(
            (c) => c.parent === v.parent && c.id !== id && c.page === page.id
          )
          .sort((a, b) => a.order - b.order);
        list.splice(
          list.findIndex((c) => c.id === v.id) + (relative < 0.5 ? 1 : 0),
          0,
          a
        );
        list.forEach((c, i) => (c.order = i + 1));
      }
    });
  }
  const first = Math.max(
    0,
    Math.min(rows.length - 80, Math.floor(scroll / 30) - 8)
  );
  return (
    <>
      <div className='tabs'>
        {["Layers", "Assets", "Tokens"].map((t) => (
          <button
            key={t}
            className={e.left === t ? "active" : ""}
            onClick={() => {
              e.setLeft(t);
              query("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {e.left === "Layers" && (
        <section>
          <div className='row tight'>
            <strong>Pages</strong>
            <span className='grow' />
            <button title='Move page up' onClick={() => reorder(-1)}>
              <ArrowUp />
            </button>
            <button title='Move page down' onClick={() => reorder(1)}>
              <ArrowDown />
            </button>
            <button title='Duplicate page' onClick={() => addPage(true)}>
              <Copy />
            </button>
            <button title='Add page' onClick={() => addPage()}>
              <Plus />
            </button>
          </div>
          {doc.pages.map((p) => (
            <div key={p.id} className='row tight'>
              <button
                className={"grow " + (p === page ? "active" : "")}
                onClick={() => go(p.id)}
                onDoubleClick={() => {
                  const name = prompt("Rename page", p.name);
                  if (name)
                    edit((d) => {
                      d.pages.find((a) => a.id === p.id)!.name = name;
                    });
                }}
              >
                {p.name}
              </button>
              {doc.pages.length > 1 && (
                <button
                  title='Delete page'
                  onClick={() => {
                    if (confirm("Remove " + p.name + " and all layers?")) {
                      edit((d) => {
                        d.pages = d.pages.filter((v) => v.id !== p.id);
                        d.nodes = d.nodes.filter((v) => v.page !== p.id);
                      });
                      if (p === page) go(doc.pages.find((v) => v !== p)!.id);
                    }
                  }}
                >
                  <Trash2 />
                </button>
              )}
            </div>
          ))}
        </section>
      )}
      <div className='search'>
        <input
          placeholder={"Search " + e.left.toLowerCase()}
          value={search}
          onChange={(ev) => query(ev.target.value)}
        />
        {e.left === "Layers" && (
          <select
            title='Filter layers'
            value={filter}
            onChange={(ev) => choose(ev.target.value)}
          >
            {["All", "Locked", "Hidden", ...kinds].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
      </div>
      {e.left === "Layers" ? (
        <>
          <div
            className='treeTitle'
            onDragOver={(ev) => ev.preventDefault()}
            onDrop={(ev) => drop(ev)}
          >
            Layers <small>{nodes.length}</small>
          </div>
          <div
            className='tree'
            onScroll={(ev) => offset(ev.currentTarget.scrollTop)}
          >
            {!rows.length && (
              <p>
                {nodes.length
                  ? "No matches"
                  : "Draw on the canvas or choose a frame preset."}
              </p>
            )}
            <div style={{ height: rows.length * 30, paddingTop: first * 30 }}>
              {rows.slice(first, first + 80).map(({ v, depth }) => {
                const Icon =
                  v.main || v.instance
                    ? Component
                    : v.kind === "text"
                      ? Type
                      : v.kind === "image"
                        ? Picture
                        : v.kind === "frame"
                          ? Frame
                          : v.kind === "path"
                            ? PenTool
                            : Square;
                return (
                  <div
                    key={v.id}
                    className={
                      "layer " + (e.ids.includes(v.id) ? "active" : "")
                    }
                    style={{
                      paddingLeft: 6 + depth * 12,
                      opacity: v.hidden ? 0.55 : 1,
                    }}
                    draggable
                    onDragStart={(ev) => ev.dataTransfer.setData("layer", v.id)}
                    onDragOver={(ev) => {
                      ev.preventDefault();
                      ev.currentTarget.dataset.over = "yes";
                    }}
                    onDragLeave={(ev) => delete ev.currentTarget.dataset.over}
                    onDrop={(ev) => {
                      delete ev.currentTarget.dataset.over;
                      drop(ev, v);
                    }}
                  >
                    <button
                      title='Expand or collapse'
                      disabled={!map.has(v.id)}
                      onClick={() =>
                        toggle(
                          closed.includes(v.id)
                            ? closed.filter((k) => k !== v.id)
                            : [...closed, v.id]
                        )
                      }
                    >
                      {map.has(v.id) ? (
                        closed.includes(v.id) ? (
                          <ChevronRight />
                        ) : (
                          <ChevronDown />
                        )
                      ) : null}
                    </button>
                    <Icon />
                    <button
                      className='grow'
                      onClick={(ev) => {
                        select(
                          ev.shiftKey
                            ? e.ids.includes(v.id)
                              ? e.ids.filter((k) => k !== v.id)
                              : [...e.ids, v.id]
                            : [v.id]
                        );
                        if (search) e.fit([v]);
                      }}
                      onDoubleClick={() => {
                        const name = prompt("Rename layer", v.name);
                        if (name) e.change({ name }, [v.id]);
                      }}
                    >
                      {v.name}
                    </button>
                    <button
                      title={v.locked ? "Unlock" : "Lock"}
                      onClick={() => e.change({ locked: !v.locked }, [v.id])}
                    >
                      {v.locked ? <Lock /> : <Unlock />}
                    </button>
                    <button
                      title={v.hidden ? "Show" : "Hide"}
                      onClick={() => e.change({ hidden: !v.hidden }, [v.id])}
                    >
                      {v.hidden ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : e.left === "Assets" ? (
        <>
          <section>
            <h4>Icons</h4>
            <div className='row'>
              {Object.entries(icons)
                .filter(([k]) => match(k))
                .map(([name, d]) => (
                  <button
                    key={name}
                    title={name}
                    onClick={() => {
                      const parent = e.n?.kind === "frame" ? e.n : undefined;
                      const v = e.create(
                        "icon",
                        {
                          d,
                          sw: 2,
                          stroke: "#7864ff",
                          cap: "round",
                          join: "round",
                          vw: 24,
                          vh: 24,
                          w: 24,
                          h: 24,
                          name,
                          parent: parent?.id || "root",
                        },
                        parent ? { x: 32, y: 32 } : e.center
                      );
                      select([v.id]);
                    }}
                  >
                    <svg viewBox='0 0 24 24'>
                      <path
                        d={d}
                        stroke='currentColor'
                        strokeWidth={2}
                        fill='none'
                      />
                    </svg>
                  </button>
                ))}
            </div>
          </section>
          <section>
            <h4>Components & images</h4>
            {!doc.nodes.some((v) => v.main || v.src) && (
              <p>Make a main component or import an image to reuse it here.</p>
            )}
            {doc.nodes
              .filter((v) => (v.main || v.src) && match(v.name))
              .map((v) => (
                <button
                  key={v.id}
                  className='asset'
                  draggable
                  onDragStart={(ev) => ev.dataTransfer.setData("asset", v.id)}
                  onClick={() =>
                    v.main ? e.instance(v) : e.duplicate(doc.nodes, [v.id])
                  }
                >
                  <svg viewBox={[v.x, v.y, v.w, v.h].join(" ")}>
                    <Scene nodes={doc.nodes} root={v.id} />
                  </svg>
                  {v.name}
                </button>
              ))}
          </section>
        </>
      ) : (
        <>
          <section>
            <h4>Variables</h4>
            <Pick
              label='Mode'
              choices={["light", "dark"]}
              value={doc.mode}
              set={(s) =>
                edit((d) => {
                  d.mode = s === "light" ? "light" : "dark";
                })
              }
            />
            <button
              onClick={() =>
                edit((d) =>
                  d.tokens.push({
                    id: uid(),
                    name: "Color " + (d.tokens.length + 1),
                    field: "fill",
                    light: "#7255ff",
                    dark: "#a899ff",
                  })
                )
              }
            >
              Add variable
            </button>
          </section>
          {doc.tokens
            .filter((t) => match(t.name))
            .map((t) => {
              const update = (p: Partial<typeof t>) =>
                edit((d) =>
                  Object.assign(d.tokens.find((v) => v.id === t.id)!, p)
                );
              return (
                <section key={t.id}>
                  <Field
                    label='Name'
                    value={t.name}
                    set={(name) => update({ name })}
                  />
                  <Pick
                    label='Property'
                    choices={[
                      "fill",
                      "stroke",
                      "r",
                      "gap",
                      "text",
                      "fontSize",
                      "hidden",
                    ]}
                    value={t.field}
                    set={(field) => update({ field: field as typeof t.field })}
                  />
                  {(["light", "dark"] as const).map((k) => (
                    <label key={k}>
                      {k}
                      <Field
                        label={k}
                        value={t[k]}
                        set={(v) => update({ [k]: v })}
                      />
                    </label>
                  ))}
                  <select
                    aria-label='Alias'
                    value={t.alias || ""}
                    onChange={(ev) =>
                      update({ alias: ev.target.value || undefined })
                    }
                  >
                    <option value=''>No alias</option>
                    {doc.tokens
                      .filter((a) => a !== t)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                  <button
                    disabled={!e.n}
                    onClick={() => e.change({ token: t.id })}
                  >
                    Bind selection
                  </button>
                </section>
              );
            })}
          <section>
            <h4>Shared styles</h4>
            {!doc.styles.length && (
              <p>Save a style under Component & styles in Design.</p>
            )}
            {doc.styles
              .filter((t) => match(t.name))
              .map((s) => (
                <div key={s.id}>
                  <button
                    disabled={!e.n}
                    onClick={() => e.change({ style: s.id })}
                  >
                    {s.name}
                  </button>
                  <Color
                    value={s.props.fill}
                    set={(fill) =>
                      edit((d) => {
                        d.styles.find((a) => a.id === s.id)!.props.fill = fill;
                      })
                    }
                  />
                </div>
              ))}
          </section>
        </>
      )}
    </>
  );
}
