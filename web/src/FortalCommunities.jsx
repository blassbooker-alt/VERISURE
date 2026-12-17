import { useEffect, useState } from "react";
import { LoaderCircle, Lock, Plus, Send, Users } from "lucide-react";

export default function FortalCommunities({ client, configured, session, notify }) {
  const [communities, setCommunities] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [posts, setPosts] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ name: "", description: "", visibility: "public" });
  const [postDraft, setPostDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const userId = session?.user?.id;

  const load = async () => {
    if (!configured || !client || !userId) {
      setError("Entre na sua conta para participar das comunidades.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const [communitiesResult, membershipsResult] = await Promise.all([
      client.from("fortal_communities").select("*").order("created_at", { ascending: false }),
      client.from("fortal_community_members").select("community_id,user_id,role"),
    ]);
    if (communitiesResult.error || membershipsResult.error) {
      setError("As comunidades ainda não estão disponíveis neste ambiente. O banco precisa aplicar a migração da ETAPA 2.");
      setLoading(false);
      return;
    }
    const nextCommunities = communitiesResult.data || [];
    setCommunities(nextCommunities);
    setMemberships(membershipsResult.data || []);
    if (!selectedId && nextCommunities.length) setSelectedId(nextCommunities[0].id);
    setLoading(false);
  };

  const loadPosts = async communityId => {
    if (!communityId) return;
    const { data, error: postsError } = await client.from("fortal_community_posts").select("id,community_id,author_id,body,created_at").eq("community_id", communityId).order("created_at", { ascending: false }).limit(50);
    setPosts(postsError ? [] : data || []);
  };

  useEffect(() => { void load(); }, [client, configured, userId]);
  useEffect(() => { void loadPosts(selectedId); }, [selectedId]);

  const joined = memberships.some(item => item.community_id === selectedId && item.user_id === userId);
  const selected = communities.find(item => item.id === selectedId);

  const createCommunity = async event => {
    event.preventDefault();
    if (!draft.name.trim() || !draft.description.trim()) return;
    const { data, error: createError } = await client.from("fortal_communities").insert({
      name: draft.name.trim(),
      description: draft.description.trim(),
      visibility: draft.visibility,
      owner_id: userId,
    }).select("id").single();
    if (createError) {
      setError("Não foi possível criar a comunidade.");
      return;
    }
    await client.from("fortal_community_members").insert({ community_id: data.id, user_id: userId, role: "owner" });
    setDraft({ name: "", description: "", visibility: "public" });
    setCreating(false);
    notify("Comunidade criada.");
    await load();
    setSelectedId(data.id);
  };

  return <div className="fortal-communities">
    {loading ? <p className="communities-status" role="status"><LoaderCircle className="spin" size={18} /> Carregando comunidades…</p> : error ? <div className="communities-error" role="alert">{error}</div> : <>
      <section className="communities-toolbar"><div><span className="eyebrow">FORTAL COMUNIDADES</span><h2>Encontre seu grupo.</h2></div><button className="button primary" type="button" onClick={() => setCreating(value => !value)}><Plus size={16} /> Nova comunidade</button></section>
      {creating && <form className="community-create" onSubmit={createCommunity}><label>Nome da comunidade<input required maxLength={60} value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} /></label><label>Descrição<textarea required maxLength={240} value={draft.description} onChange={event => setDraft(current => ({ ...current, description: event.target.value }))} /></label><label>Tipo<select value={draft.visibility} onChange={event => setDraft(current => ({ ...current, visibility: event.target.value }))}><option value="public">Pública</option><option value="private">Privada</option></select></label><button className="button primary" type="submit">Criar comunidade</button></form>}
      <div className="communities-layout">
        <aside className="communities-list">{communities.map(community => <button type="button" key={community.id} className={community.id === selectedId ? "active" : ""} onClick={() => setSelectedId(community.id)}><span>{community.visibility === "private" ? <Lock size={16} /> : <Users size={16} />}</span><strong>{community.name}</strong><small>{community.description}</small></button>)}</aside>
        {selected ? <section className="community-room"><header><div><span>{selected.visibility === "private" ? "Comunidade privada" : "Comunidade pública"}</span><h3>{selected.name}</h3></div>{!joined && <button className="button primary small-button" type="button" onClick={() => joinCommunity(selected)}>Participar</button>}</header><p>{selected.description}</p>{selected.visibility === "private" && !joined ? <div className="community-private-notice"><Lock size={18} /> Entre na comunidade para ver as publicações.</div> : <><div className="community-post-list">{posts.map(post => <article key={post.id}><p>{post.body}</p></article>)}</div>{joined && <form className="community-post-form" onSubmit={publishPost}><textarea required maxLength={2000} value={postDraft} onChange={event => setPostDraft(event.target.value)} placeholder="Compartilhe com o grupo..." /><button className="button primary" type="submit" aria-label="Publicar"><Send size={16} /></button></form>}</>}</section> : <p className="communities-empty">Nenhuma comunidade criada ainda.</p>}
      </div>
    </>}
  </div>;

  async function joinCommunity(community) {
    const { error: joinError } = await client.from("fortal_community_members").insert({ community_id: community.id, user_id: userId, role: "member" });
    if (joinError) { setError("Não foi possível entrar nesta comunidade."); return; }
    notify("Você entrou na comunidade.");
    await load();
  }

  async function publishPost(event) {
    event.preventDefault();
    if (!joined || !postDraft.trim()) return;
    const { error: postError } = await client.from("fortal_community_posts").insert({ community_id: selectedId, author_id: userId, body: postDraft.trim() });
    if (postError) { setError("Não foi possível publicar nesta comunidade."); return; }
    setPostDraft("");
    await loadPosts(selectedId);
  }
}
