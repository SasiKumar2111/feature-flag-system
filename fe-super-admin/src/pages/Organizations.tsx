import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../client/apiClient';
import { getRoleFromToken } from '../client/auth';
import './Organizations.css';

interface Organization { id: number; name: string; domain: string | null; created_at: string; }
interface AdminForm { email: string; password: string; firstName: string; lastName: string; }

const emptyAdmin = (): AdminForm => ({ email: '', password: '', firstName: '', lastName: '' });

function Organizations() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgDomain, setOrgDomain] = useState('');
  const [admins, setAdmins] = useState<AdminForm[]>([emptyAdmin()]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add Admin to existing org
  const [addAdminOrgId, setAddAdminOrgId] = useState<number | null>(null);
  const [newAdmin, setNewAdmin] = useState<AdminForm>(emptyAdmin());

  const navigate = useNavigate();

  useEffect(() => {
    if (getRoleFromToken() !== 'super_admin') { navigate('/login'); return; }
    fetchOrgs();
  }, []);

  const fetchOrgs = async () => {
    try { const res = await apiClient.get('/organizations'); setOrgs(res.data.organizations || []); }
    catch { setError('Failed to load organizations'); }
  };

  const updateAdmin = (index: number, field: keyof AdminForm, value: string) => {
    const updated = [...admins];
    updated[index] = { ...updated[index], [field]: value };
    setAdmins(updated);
  };

  const addAdminRow = () => setAdmins([...admins, emptyAdmin()]);

  const removeAdminRow = (index: number) => {
    if (admins.length <= 1) return;
    setAdmins(admins.filter((_, i) => i !== index));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setSuccess('');
    try {
      await apiClient.post('/organizations', { name: orgName, domain: orgDomain || null, admins });
      setSuccess(`Organization "${orgName}" created with ${admins.length} admin(s)`);
      setOrgName(''); setOrgDomain(''); setAdmins([emptyAdmin()]);
      setIsCreating(false); fetchOrgs();
    } catch (err: any) { setError(err.response?.data?.error || 'Failed to create'); }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setSuccess('');
    if (!addAdminOrgId) return;
    try {
      await apiClient.post(`/organizations/${addAdminOrgId}/admins`, newAdmin);
      setSuccess(`Admin ${newAdmin.email} added successfully`);
      setAddAdminOrgId(null); setNewAdmin(emptyAdmin());
    } catch (err: any) { setError(err.response?.data?.error || 'Failed to add admin'); }
  };

  return (
    <div className="page">
      <header className="header">
        <h1>Super Admin Panel</h1>
        <button onClick={() => { localStorage.removeItem('token'); navigate('/login'); }}>Logout</button>
      </header>

      <div className="container">
        <div className="top-bar">
          <h2>Organizations</h2>
          <button onClick={() => setIsCreating(!isCreating)}>{isCreating ? 'Cancel' : '+ Create Organization'}</button>
        </div>

        {success && <div className="success">{success}</div>}
        {error && <div className="error">{error}</div>}

        {isCreating && (
          <div className="create-form">
            <h3>New Organization + Admins</h3>
            <form onSubmit={handleCreate}>
              <div className="section">
                <h4>Organization</h4>
                <div className="field"><label>Name *</label><input value={orgName} onChange={e => setOrgName(e.target.value)} required /></div>
                <div className="field"><label>Domain</label><input value={orgDomain} onChange={e => setOrgDomain(e.target.value)} placeholder="optional" /></div>
              </div>

              {admins.map((admin, i) => (
                <div className="section" key={i}>
                  <h4>
                    Admin {i + 1}
                    {admins.length > 1 && <button type="button" className="remove-btn" onClick={() => removeAdminRow(i)}>✕ Remove</button>}
                  </h4>
                  <div className="row">
                    <div className="field"><label>First Name *</label><input value={admin.firstName} onChange={e => updateAdmin(i, 'firstName', e.target.value)} required /></div>
                    <div className="field"><label>Last Name *</label><input value={admin.lastName} onChange={e => updateAdmin(i, 'lastName', e.target.value)} required /></div>
                  </div>
                  <div className="field"><label>Email *</label><input type="email" value={admin.email} onChange={e => updateAdmin(i, 'email', e.target.value)} required /></div>
                  <div className="field"><label>Password *</label><input type="password" value={admin.password} onChange={e => updateAdmin(i, 'password', e.target.value)} minLength={6} required /></div>
                </div>
              ))}

              <div className="row">
                <button type="button" className="add-admin-btn" onClick={addAdminRow}>+ Add Another Admin</button>
                <button type="submit">Create Organization</button>
              </div>
            </form>
          </div>
        )}

        {/* Add Admin to existing org */}
        {addAdminOrgId && (
          <div className="create-form">
            <h3>Add Admin to: {orgs.find(o => o.id === addAdminOrgId)?.name}</h3>
            <form onSubmit={handleAddAdmin}>
              <div className="row">
                <div className="field"><label>First Name *</label><input value={newAdmin.firstName} onChange={e => setNewAdmin({ ...newAdmin, firstName: e.target.value })} required /></div>
                <div className="field"><label>Last Name *</label><input value={newAdmin.lastName} onChange={e => setNewAdmin({ ...newAdmin, lastName: e.target.value })} required /></div>
              </div>
              <div className="field"><label>Email *</label><input type="email" value={newAdmin.email} onChange={e => setNewAdmin({ ...newAdmin, email: e.target.value })} required /></div>
              <div className="field"><label>Password *</label><input type="password" value={newAdmin.password} onChange={e => setNewAdmin({ ...newAdmin, password: e.target.value })} minLength={6} required /></div>
              <div className="row">
                <button type="submit">Add Admin</button>
                <button type="button" onClick={() => setAddAdminOrgId(null)}>Cancel</button>
              </div>
            </form>
          </div>
        )}

        <table>
          <thead><tr><th>ID</th><th>Name</th><th>Domain</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody>
            {orgs.length === 0 ? <tr><td colSpan={5}>No organizations yet.</td></tr> :
              orgs.map(o => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>{o.name}</td>
                  <td>{o.domain || '-'}</td>
                  <td>{new Date(o.created_at).toLocaleDateString()}</td>
                  <td><button onClick={() => setAddAdminOrgId(o.id)}>+ Add Admin</button></td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Organizations;
