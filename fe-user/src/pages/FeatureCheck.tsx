import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../client/apiClient';
import { getRoleFromToken } from '../client/auth';
import './FeatureCheck.css';

interface FeatureFlag { id: number; feature_key: string; name: string; description: string | null; is_enabled: boolean; }

function FeatureCheck() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const role = getRoleFromToken();
    if (role !== 'end_user' && role !== 'org_admin') { navigate('/login'); return; }
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setIsLoading(true); setError('');
    try { const res = await apiClient.get('/feature-flags/user/all'); setFlags(res.data.featureFlags || []); }
    catch { setError('Failed to load flags'); }
    finally { setIsLoading(false); }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setIsLoading(true);
    try {
      if (!search.trim()) { await fetchAll(); return; }
      const res = await apiClient.get(`/feature-flags/user/search?search=${encodeURIComponent(search)}`);
      setFlags(res.data.featureFlags || []);
    } catch { setError('Search failed'); }
    finally { setIsLoading(false); }
  };

  return (
    <div className="page">
      <header className="header">
        <h1>Feature Flags</h1>
        <button onClick={() => { localStorage.removeItem('token'); navigate('/login'); }}>Logout</button>
      </header>

      <div className="container">
        <form className="search-bar" onSubmit={handleSearch}>
          <input placeholder="Search by key or name..." value={search} onChange={e => setSearch(e.target.value)} />
          <button type="submit">Search</button>
          <button type="button" onClick={fetchAll}>Show All</button>
        </form>

        {error && <div className="error">{error}</div>}

        {isLoading ? <p className="empty">Loading...</p> :
          flags.length === 0 ? <p className="empty">No feature flags found.</p> :
          flags.map(f => (
            <div key={f.id} className="flag-card">
              <div className="flag-top">
                <div><strong>{f.name}</strong><code>{f.feature_key}</code></div>
                <span className={f.is_enabled ? 'status-on' : 'status-off'}>{f.is_enabled ? '✓ ENABLED' : '✗ DISABLED'}</span>
              </div>
              {f.description && <p className="flag-desc">{f.description}</p>}
            </div>
          ))
        }
      </div>
    </div>
  );
}

export default FeatureCheck;
