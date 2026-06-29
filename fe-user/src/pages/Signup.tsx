import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiClient from '../client/apiClient';
import './Signup.css';

function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [orgId, setOrgId] = useState('');
  const [orgs, setOrgs] = useState<{ id: number; name: string }[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    apiClient.get('/organizations/public').then(r => setOrgs(r.data.organizations || [])).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setIsLoading(true);
    try {
      const res = await apiClient.post('/auth/end-user/signup', { email, password, firstName, lastName, organizationId: parseInt(orgId) });
      localStorage.setItem('token', res.data.token);
      navigate('/feature-check');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Signup failed.');
    } finally { setIsLoading(false); }
  };

  return (
    <div className="signup-page">
      <div className="signup-card">
        <h2>Sign Up</h2>
        <p>Create an End User account</p>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Organization</label>
            <select value={orgId} onChange={e => setOrgId(e.target.value)} required>
              <option value="">Select Organization</option>
              {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div className="row">
            <div className="field"><label>First Name</label><input value={firstName} onChange={e => setFirstName(e.target.value)} required /></div>
            <div className="field"><label>Last Name</label><input value={lastName} onChange={e => setLastName(e.target.value)} required /></div>
          </div>
          <div className="field"><label>Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
          <div className="field"><label>Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={6} required /></div>
          {error && <div className="error">{error}</div>}
          <button type="submit" disabled={isLoading}>{isLoading ? 'Signing up...' : 'Sign Up'}</button>
        </form>
        <div className="links"><Link to="/login">Already have an account? Login</Link></div>
      </div>
    </div>
  );
}

export default Signup;
