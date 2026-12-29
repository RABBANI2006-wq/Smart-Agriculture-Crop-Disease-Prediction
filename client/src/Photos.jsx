import { useEffect, useState } from 'react';

export default function Photos() {
  const [pics, setPics] = useState();
  useEffect(() => {
    Promise.all(['paddy field farmers India', 'tractor farm field India', 'irrigation sprinkler field', 'borewell pump farm', 'scarecrow field', 'village farm India'].map((q) =>
      fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=1&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=500`)
        .then((r) => r.json()).then((d) => ({ q, ...Object.values(d.query.pages)[0].imageinfo[0] })).catch(() => null))).then((x) => setPics(x.filter(Boolean)));
  }, []);
  return <section className="card" id="photos"><h2>Real farm photos</h2><p className="muted">Reference photos from Wikimedia Commons, not from your farm. Open one for its licence.</p>
    {!pics ? <p>Loading photos…</p> : !pics.length ? <p>Photos need an internet connection.</p> : <div className="photos">{pics.map((p) => <figure key={p.q}><a href={p.descriptionurl} target="_blank" rel="noreferrer"><img src={p.thumburl} alt={p.q} /></a>
      <figcaption>{p.q}. Credit: {(p.extmetadata.Artist?.value || 'see source').replace(/<[^>]+>/g, '')}, {p.extmetadata.LicenseShortName?.value}</figcaption></figure>)}</div>}</section>;
}
