import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, Button, Switch, message, Popconfirm } from 'antd';
import apiClient from '../client/apiClient';
import { getRoleFromToken } from '../client/auth';
import './Dashboard.css';

interface FeatureFlag {
  id: number;
  feature_key: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
}

function Dashboard() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [orgName, setOrgName] = useState('');
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editEnabled, setEditEnabled] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    if (getRoleFromToken() !== 'org_admin') { navigate('/login'); return; }
    fetchOrg();
    fetchFlags();
  }, []);

  const fetchOrg = async () => {
    try {
      const res = await apiClient.get('/organizations/my-org');
      setOrgName(res.data.organization?.name || '');
    } catch { /* ignore */ }
  };

  const fetchFlags = async () => {
    try {
      const res = await apiClient.get('/feature-flags');
      setFlags(res.data.featureFlags || []);
    } catch { message.error('Failed to load flags'); }
  };

  const handleSearch = async (term: string) => {
    setSearch(term);
    if (!term.trim()) {
      await fetchFlags();
      return;
    }
    try {
      const res = await apiClient.get(`/feature-flags/search?search=${encodeURIComponent(term)}`);
      setFlags(res.data.featureFlags || []);
    } catch { message.error('Search failed'); }
  };

  const handleCreate = async () => {
    if (!newKey || !newName) { message.error('Key and name are required'); return; }
    try {
      await apiClient.post('/feature-flags', { featureKey: newKey, name: newName, description: newDesc || null });
      message.success('Created');
      setNewKey(''); setNewName(''); setNewDesc('');
      setCreateOpen(false);
      await fetchFlags();
    } catch (e: any) { message.error(e.response?.data?.error || 'Failed'); }
  };

  const openEdit = (f: FeatureFlag) => {
    setEditId(f.id); setEditName(f.name); setEditDesc(f.description || ''); setEditEnabled(f.is_enabled);
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    if (!editId) return;
    try {
      await apiClient.put(`/feature-flags/${editId}`, { name: editName, description: editDesc || null, isEnabled: editEnabled });
      message.success('Updated');
      setEditOpen(false);
      setEditId(null);
      await fetchFlags();
    } catch (e: any) { message.error(e.response?.data?.error || 'Failed'); }
  };

  const handleToggle = async (f: FeatureFlag) => {
    try {
      await apiClient.put(`/feature-flags/${f.id}`, { name: f.name, description: f.description, isEnabled: !f.is_enabled });
      await fetchFlags();
    } catch { message.error('Failed to toggle'); }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiClient.delete(`/feature-flags/${id}`);
      message.success('Deleted');
      await fetchFlags();
    } catch (e: any) { message.error(e.response?.data?.error || 'Failed'); }
  };

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>{orgName || 'Dashboard'}</h1>
          <small>Feature Flag Management</small>
        </div>
        <Button danger onClick={() => { localStorage.removeItem('token'); navigate('/login'); }}>Logout</Button>
      </header>

      <div className="container">
        <div className="top-bar">
          <input placeholder="Search flags..." value={search} onChange={e => handleSearch(e.target.value)} />
          <Button type="primary" onClick={() => setCreateOpen(true)}>+ Create Flag</Button>
        </div>

        {flags.length === 0 ? (
          <div className="empty">{search ? 'No flags match your search.' : 'No feature flags yet.'}</div>
        ) : (
          flags.map(f => (
            <div key={f.id} className="flag-card">
              <div className="flag-top">
                <div>
                  <strong>{f.name}</strong>
                  <code>{f.feature_key}</code>
                </div>
                <Switch checked={f.is_enabled} onChange={() => handleToggle(f)} checkedChildren="ON" unCheckedChildren="OFF" />
              </div>
              {f.description && <p className="flag-desc">{f.description}</p>}
              <div className="flag-actions">
                <Button size="small" onClick={() => openEdit(f)}>Edit</Button>
                <Popconfirm title="Delete this flag?" onConfirm={() => handleDelete(f.id)} okText="Yes" cancelText="No">
                  <Button size="small" danger>Delete</Button>
                </Popconfirm>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal title="Create Feature Flag" open={createOpen} onOk={handleCreate} onCancel={() => setCreateOpen(false)} okText="Create">
        <div className="modal-field"><label>Feature Key</label><input value={newKey} onChange={e => setNewKey(e.target.value)} placeholder="e.g., dark_mode" /></div>
        <div className="modal-field"><label>Name</label><input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Feature name" /></div>
        <div className="modal-field"><label>Description</label><textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="Optional" /></div>
      </Modal>

      <Modal title="Edit Feature Flag" open={editOpen} onOk={handleUpdate} onCancel={() => { setEditOpen(false); setEditId(null); }} okText="Save">
        <div className="modal-field"><label>Name</label><input value={editName} onChange={e => setEditName(e.target.value)} /></div>
        <div className="modal-field"><label>Description</label><textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} /></div>
        <div className="modal-field"><label>Enabled</label><br/><Switch checked={editEnabled} onChange={c => setEditEnabled(c)} /></div>
      </Modal>
    </div>
  );
}

export default Dashboard;
