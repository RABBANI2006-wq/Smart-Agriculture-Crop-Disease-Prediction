export const ZONES = ['North', 'East', 'South', 'West'];
export const CROPS = { North: 'Paddy', East: 'Wheat', South: 'Maize', West: 'Tomato' };
export const COLORS = { North: '#257de0', East: '#f47230', South: '#00b894', West: '#f2a600' };
export const api = async (u, body) => {
  const r = await fetch('/api' + u, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Request failed');
  return r.json();
};
