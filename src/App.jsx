import { useEffect, useState } from 'react'
import {
  Bike, Package, Clock3, CheckCircle2, Users, History, LogOut,
  Plus, MapPin, Navigation, RefreshCw, AlertCircle, Store, Truck
} from 'lucide-react'
import { supabase, isSupabaseConfigured } from './supabase'

const statusLabels = {
  pending: 'Pendente',
  offered: 'Aguardando aceite',
  accepted: 'Aceita',
  rejected: 'Recusada',
  in_route: 'Em rota',
  delivered: 'Entregue',
  cancelled: 'Cancelada'
}

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMode, setAuthMode] = useState('login')
const [newPassword, setNewPassword] = useState('')
const [confirmPassword, setConfirmPassword] = useState('')
const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [tab, setTab] = useState('overview')
  const [deliveries, setDeliveries] = useState([])
  const [motoboys, setMotoboys] = useState([])
  const [busy, setBusy] = useState(false)
  const [editingMotoboy, setEditingMotoboy] = useState(null)
const [riderForm, setRiderForm] = useState({
  full_name: '',
  phone: '',
  active: true
})
const [savingRider, setSavingRider] = useState(false)

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session) loadProfile(data.session.user.id)
      else setLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
if (_event === 'PASSWORD_RECOVERY') {
  setAuthMode('reset')
}
      setSession(nextSession)
      if (nextSession) loadProfile(nextSession.user.id)
      else { setProfile(null); setDeliveries([]); setMotoboys([]); setLoading(false) }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function loadProfile(userId) {
    setLoading(true); setError('')
    const { data, error: e } = await supabase.from('profiles')
      .select('id, full_name, role, active').eq('id', userId).single()
    if (e) setError('Não foi possível carregar seu perfil: ' + e.message)
    else if (!data.active) setError('Seu acesso está desativado. Fale com a loja.')
    else { setProfile(data); await loadData(data) }
    setLoading(false)
  }

  async function loadData(currentProfile = profile) {
    if (!currentProfile) return
    setBusy(true)
    const deliveryQuery = supabase.from('deliveries').select('*').order('created_at', { ascending: false })
    const { data, error: e } = await deliveryQuery
    if (e) setError('Erro ao carregar entregas: ' + e.message)
    else setDeliveries(data || [])
    if (currentProfile.role === 'admin') {
      const { data: riders, error: re } = await supabase.from('motoboys')
        .select('id, user_id, vehicle, plate, profiles(full_name, phone, active)')
      if (!re) setMotoboys(riders || [])
    }
    setBusy(false)
  }

  async function signIn(event) {
    event.preventDefault(); setError('')
    const { error: e } = await supabase.auth.signInWithPassword({ email, password })
    if (e) setError('Não foi possível entrar. Confira e-mail e senha.')
  }

async function sendPasswordReset(event) {
  event.preventDefault()
  setError('')
  setNotice('')

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin
  })

  if (error) {
    setError(error.message)
  } else {
    setNotice('Enviamos um link de recuperação para seu e-mail.')
  }
}

async function updatePassword(event) {
  event.preventDefault()
  setError('')
  setNotice('')

  if (newPassword.length < 8) {
    setError('A senha precisa ter pelo menos 8 caracteres.')
    return
  }

  if (newPassword !== confirmPassword) {
    setError('As senhas não são iguais.')
    return
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword
  })

  if (error) {
    setError(error.message)
  } else {
    setNotice('Senha alterada com sucesso!')
    setNewPassword('')
    setConfirmPassword('')
    setAuthMode('login')
  }
}
  async function signOut() { await supabase.auth.signOut() }

async function saveMotoboy(event) {
  event.preventDefault()

  if (!editingMotoboy) return

  const name = riderForm.full_name.trim()

  if (!name) {
    setError('Informe o nome do motoboy.')
    return
  }

  setSavingRider(true)
  setError('')

  const { error: saveError } = await supabase
    .from('profiles')
    .update({
      full_name: name,
      phone: riderForm.phone.trim() || null,
      active: riderForm.active
    })
    .eq('id', editingMotoboy.user_id)

  if (saveError) {
    setError('Erro ao salvar: ' + saveError.message)
  } else {
    setNotice('Motoboy atualizado com sucesso!')
    setEditingMotoboy(null)
    await loadData()
  }

  setSavingRider(false)
}
  async function riderAction(fn, id) {
    setError('')
    const { error: e } = await supabase.rpc(fn, { p_delivery_id: id })
    if (e) setError(e.message)
    else await loadData()
  }

  if (!isSupabaseConfigured) return <SetupScreen />
  if (loading) return <div className="center-screen"><div className="spinner"/><p>Carregando Dilza Ramos Delivery...</p></div>
 
if (!session || authMode !== 'login') return (
  <main className="login-shell">
    <section className="login-card">
      <div className="brand-mark"><Store size={25}/></div>
      <div className="brand-name">DILZA RAMOS</div>
      <div className="brand-sub">STUDIO CRIATIVO & PRESENTES</div>
      <div className="login-divider"/>
      <h1>Delivery</h1>

      {authMode === 'login' && (
        <>
          <p className="muted">Acesse seu espaço de entregas</p>
          <form onSubmit={signIn}>
            <label>E-mail</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seuemail@exemplo.com" required/>
            <label>Senha</label>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Sua senha" required/>
            <button className="primary full">Entrar</button>
          </form>
          <button type="button" className="tiny" onClick={()=>{setAuthMode('forgot');setError('');setNotice('')}}>
            Esqueci minha senha
          </button>
        </>
      )}

      {authMode === 'forgot' && (
        <>
          <p className="muted">Informe seu e-mail para receber o link de recuperação.</p>
          <form onSubmit={sendPasswordReset}>
            <label>E-mail</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seuemail@exemplo.com" required/>
            <button className="primary full">Enviar link de recuperação</button>
          </form>
          <button type="button" className="tiny" onClick={()=>{setAuthMode('login');setError('');setNotice('')}}>
            Voltar ao login
          </button>
        </>
      )}

      {authMode === 'reset' && (
        <>
          <p className="muted">Cadastre sua nova senha.</p>
          <form onSubmit={updatePassword}>
            <label>Nova senha</label>
            <input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Mínimo 8 caracteres" required/>
            <label>Confirmar nova senha</label>
            <input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Repita a senha" required/>
            <button className="primary full">Salvar nova senha</button>
          </form>
        </>
      )}

      {error && <p className="error"><AlertCircle size={16}/>{error}</p>}
      {notice && <p className="tiny">{notice}</p>}
      <p className="tiny">Acesso individual para loja e entregadores.</p>
    </section>
  </main>
)


  return <div className="app-shell">
    <aside className="sidebar">
      <div className="sidebar-brand"><div className="mini-mark"><Bike/></div><div><b>DILZA RAMOS</b><small>DELIVERY</small></div></div>
      <div className="nav-label">MENU PRINCIPAL</div>
      <button className={tab==='overview'?'nav active':'nav'} onClick={()=>setTab('overview')}><Store/>Visão geral</button>
      <button className={tab==='deliveries'?'nav active':'nav'} onClick={()=>setTab('deliveries')}><Package/>Entregas</button>
      {profile.role==='admin' && <button className={tab==='riders'?'nav active':'nav'} onClick={()=>setTab('riders')}><Users/>Motoboys</button>}
      <button className={tab==='history'?'nav active':'nav'} onClick={()=>setTab('history')}><History/>Histórico</button>
      <div className="sidebar-bottom"><button className="nav" onClick={signOut}><LogOut/>Sair</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">PAINEL {profile.role==='admin'?'DA LOJA':'DO ENTREGADOR'}</span><h1>{profile.role==='admin'?'Visão geral':'Minhas entregas'}</h1></div><div className="user-pill"><span className="avatar">{(profile.full_name||'U').charAt(0)}</span><div><b>{profile.full_name}</b><small>{profile.role==='admin'?'Administrador':'Motoboy'}</small></div><button className="icon-btn" title="Sair" onClick={signOut}><LogOut size={18}/></button></div></header>
      {error && <div className="alert"><AlertCircle size={17}/>{error}</div>}
      <div className="toolbar"><span>Atualizado ao consultar o banco de dados</span><button className="secondary" onClick={()=>loadData()}><RefreshCw size={16}/> Atualizar</button></div>
      {tab==='overview' && (<>
<section className="stats">
        <Stat icon={<Package/>} label="Total de entregas" value={deliveries.length}/>
        <Stat icon={<Clock3/>} label="Aguardando" value={deliveries.filter(d=>['pending','offered'].includes(d.status)).length}/>
        <Stat icon={<Truck/>} label="Em rota" value={deliveries.filter(d=>d.status==='in_route').length}/>
        <Stat icon={<CheckCircle2/>} label="Concluídas" value={deliveries.filter(d=>d.status==='delivered').length}/>
      </section><section className="panel"><div className="panel-head"><div><h2>Entregas recentes</h2><p>Movimentação mais recente da operação</p></div><button className="secondary" onClick={()=>setTab('deliveries')}>Ver todas</button></div><DeliveryList deliveries={deliveries.slice(0,5)} admin={profile.role==='admin'} action={riderAction}/></section></>}
      {tab==='deliveries' && <section className="panel"><div className="panel-head"><div><h2>{profile.role==='admin'?'Todas as entregas':'Minhas entregas'}</h2><p>Entregas disponíveis conforme suas permissões</p></div></div><DeliveryList deliveries={deliveries} admin={profile.role==='admin'} action={riderAction}/></section>}
      {tab==='riders' && profile.role==='admin' && (
  <section className="panel">
    <div className="panel-head">
      <div>
        <h2>Equipe de motoboys</h2>
        <p>Gerencie os entregadores cadastrados</p>
      </div>
    </div>

    {motoboys.length ? motoboys.map(r => (
      <div className="rider-row" key={r.id}>
        <div className="rider-avatar"><Bike/></div>

        <div>
          <b>{r.profiles?.full_name || 'Motoboy'}</b>
          <small>{r.profiles?.phone || 'Telefone não informado'}</small>
        </div>

        <span className={`status ${r.profiles?.active ? 'status-green' : 'status-purple'}`}>
          {r.profiles?.active ? 'Ativo' : 'Inativo'}
        </span>

        <button
          className="secondary small"
          onClick={() => {
            setEditingMotoboy(r)
            setRiderForm({
              full_name: r.profiles?.full_name || '',
              phone: r.profiles?.phone || '',
              active: r.profiles?.active ?? true
            })
            setError('')
            setNotice('')
          }}
        >
          Editar
        </button>
      </div>
    )) : <Empty text="Nenhum motoboy encontrado." />}

    {editingMotoboy && (
      <form className="panel" onSubmit={saveMotoboy}>
        <div className="panel-head">
          <h2>Editar motoboy</h2>
        </div>

        <label>Nome completo</label>
        <input
          type="text"
          value={riderForm.full_name}
          onChange={e => setRiderForm({...riderForm, full_name:e.target.value})}
          required
        />

        <label>Telefone</label>
        <input
          type="tel"
          value={riderForm.phone}
          onChange={e => setRiderForm({...riderForm, phone:e.target.value})}
          placeholder="Digite o telefone"
        />

        <label>
          <input
            type="checkbox"
            checked={riderForm.active}
            onChange={e => setRiderForm({...riderForm, active:e.target.checked})}
          />
          Motoboy ativo
        </label>

        <button className="primary" type="submit" disabled={savingRider}>
          {savingRider ? 'Salvando...' : 'Salvar alterações'}
        </button>

        <button
          className="secondary"
          type="button"
          onClick={() => setEditingMotoboy(null)}
        >
          Cancelar
        </button>
      </form>
    )}
  </section>
)}

      {tab==='history' && <section className="panel"><div className="panel-head"><div><h2>Histórico</h2><p>Eventos registrados nas entregas</p></div></div><Empty text="O histórico será exibido aqui conforme os eventos forem registrados."/></section>}
      <footer>© {new Date().getFullYear()} Dilza Ramos Studio Criativo & Presentes</footer>
    </main>
  </div>
}

function Stat({icon,label,value}) { return <div className="stat-card"><div className="stat-icon">{icon}</div><div><strong>{value}</strong><span>{label}</span></div></div> }
function DeliveryList({deliveries,admin,action}) {
  if (!deliveries.length) return <Empty text="Nenhuma entrega cadastrada até o momento."/>
  return <div className="delivery-list">{deliveries.map(d=><article className="delivery-row" key={d.id}><div className="delivery-icon"><Package/></div><div className="delivery-info"><b>{d.customer_name}</b><span><MapPin size={14}/>{d.address}</span><small>{new Date(d.created_at).toLocaleString('pt-BR')}</small></div><div className="delivery-actions"><span className={`status ${d.status==='delivered'?'status-green':d.status==='in_route'?'status-blue':'status-purple'}`}>{statusLabels[d.status]||d.status}</span>{!admin && d.status==='offered' && <div className="action-buttons"><button className="primary small" onClick={()=>action('accept_delivery',d.id)}>Aceitar</button><button className="secondary small" onClick={()=>action('reject_delivery',d.id)}>Recusar</button></div>}{!admin && d.status==='accepted' && <button className="primary small" onClick={()=>action('start_delivery',d.id)}>Iniciar rota</button>}{!admin && d.status==='in_route' && <button className="primary small" onClick={()=>action('complete_delivery',d.id)}>Finalizar</button>}</div></article>)}</div>
}
function Empty({text}) { return <div className="empty"><Package size={28}/><p>{text}</p></div> }
function SetupScreen() { return <div className="center-screen"><div className="setup-card"><div className="brand-name">DILZA RAMOS</div><h1>Configure a conexão</h1><p>Adicione a URL e a chave pública do Supabase nas variáveis de ambiente do projeto para iniciar.</p><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_ANON_KEY</code></div></div> }
