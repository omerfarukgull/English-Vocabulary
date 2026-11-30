import { mdiFire, mdiBookOpenVariant, mdiEyeOutline, mdiStarFourPoints, mdiRepeat, mdiBullseyeArrow, mdiCloseCircleOutline } from '@mdi/js';
import { Icon, ProgressBar } from '../components/ui';
import { useState } from 'react';
import { CATEGORIES, WORDS, WORD_BY_ID, catName } from '../lib/data';
import { locale, t } from '../lib/i18n';
import { addDays, dayKey, formatDayMonth, formatDayShort } from '../lib/date';
import { dueIds, streak, todayNewCount, useApp } from '../lib/store';

export default function Stats() {
  const s = useApp();
  const prog = Object.entries(s.progress);
  const learned = prog.filter(([, p]) => p.status === 'learned').length;
  const learning = prog.filter(([, p]) => p.status === 'learning').length;
  const hard = prog.filter(([, p]) => p.status === 'hard').length;
  const mastery = [
    { c: 'learned', l: t('Öğrenildi'), n: learned }, { c: 'learning', l: t('Öğreniliyor'), n: learning },
    { c: 'hard', l: t('Zorlanıyorum'), n: hard }, { c: 'new', l: t('Henüz görülmedi'), n: Math.max(0, WORDS.length - prog.length) },
  ];
  const days = Object.values(s.days);
  const correct = days.reduce((a, d) => a + d.correct, 0);
  const wrong = days.reduce((a, d) => a + d.wrong, 0);
  const acc = correct + wrong ? Math.round(correct / (correct + wrong) * 100) : null;
  const st = streak(s);
  const today = dayKey();

  // kategori zorluğu: yanlış oranı (en az 3 cevap)
  const cats = CATEGORIES.map(c => {
    let cr = 0, wr = 0;
    for (const [id, p] of prog) if (WORD_BY_ID[id].cat === c.id) { cr += p.correct; wr += p.wrong; }
    return { c, cr, wr, rate: cr + wr ? wr / (cr + wr) : 0 };
  }).filter(x => x.cr + x.wr >= 3 && x.wr > 0).sort((a, b) => b.rate - a.rate).slice(0, 3);

  const [period, setPeriod] = useState<Period>('week');
  const sumDays = (from: string, len: number) => Array.from({ length: len }, (_, i) => s.days[addDays(from, i)]).reduce((a, d) => ({ n: a.n + (d?.newWords ?? 0), r: a.r + (d?.reviews ?? 0) }), { n: 0, r: 0 });
  let buckets: { k: string; label: string; n: number; r: number }[];
  if (period === 'all') {
    const first = Object.keys(s.days).filter(k => s.days[k].newWords || s.days[k].reviews).sort()[0] ?? today;
    const weeks = Math.min(26, Math.max(4, Math.ceil((daysBetween(first, today) + 1) / 7)));
    buckets = Array.from({ length: weeks }, (_, i) => { const from = addDays(today, -7 * (weeks - i) + 1); return { k: from, label: formatDayMonth(from), ...sumDays(from, 7) }; });
  } else {
    const len = period === 'week' ? 7 : 30;
    buckets = Array.from({ length: len }, (_, i) => { const k = addDays(today, i - len + 1); return { k, label: i === len - 1 ? t('Bugün') : period === 'week' ? formatDayShort(k) : String(Number(k.slice(8))), ...sumDays(k, 1) }; });
  }
  const max = Math.max(1, ...buckets.map(b => b.n + b.r));
  const sumN = buckets.reduce((a, b) => a + b.n, 0), sumR = buckets.reduce((a, b) => a + b.r, 0);
  const slot = 280 / buckets.length, bw = Math.min(26, slot * 0.68);
  const labelEvery = period === 'week' ? 1 : period === 'month' ? 5 : Math.ceil(buckets.length / 6);
  const week = (offset: number) => Array.from({ length: 7 }, (_, i) => s.days[addDays(today, offset - i)]).reduce((a, d) => ({ n: a.n + (d?.newWords ?? 0), r: a.r + (d?.reviews ?? 0), active: a.active + (d && (d.newWords || d.reviews) ? 1 : 0) }), { n: 0, r: 0, active: 0 });
  const thisW = week(0), lastW = week(-7);

  // GitHub tarzı aktivite ısı haritası: sütun = hafta (Pzt..Paz), son sütun bu hafta
  const todayIdx = (new Date().getDay() + 6) % 7; // Pzt = 0
  const start = addDays(today, -todayIdx - (HEAT_WEEKS - 1) * 7);
  const heatRaw = Array.from({ length: HEAT_WEEKS * 7 }, (_, i) => { const k = addDays(start, i); const d = s.days[k]; const n = d?.newWords ?? 0, r = d?.reviews ?? 0; return { k, n, r, v: n + r, future: k > today }; });
  const hmax = Math.max(1, ...heatRaw.map(h => h.v));
  const heat = heatRaw.map(h => ({ ...h, lvl: h.v === 0 ? 0 : Math.min(4, Math.ceil(h.v / hmax * 4)) }));

  return (
    <div className="screen">
      <header className="top">
        <div><div className="eyebrow">{t('Gelişimin')}</div><h1>{t('İstatistik')}</h1></div>
        <div className="seg seg-sm" role="tablist" aria-label={t('Dönem')}>
          {([['week', t('Hafta')], ['month', t('Ay')], ['all', t('Tümü')]] as [Period, string][]).map(([k, l]) =>
            <button key={k} role="tab" aria-selected={period === k} className={period === k ? 'on' : ''} onClick={() => setPeriod(k)}>{l}</button>)}
        </div>
      </header>
      <section className="grid2">
        <Tile n={learned} l={t('Öğrenilen toplam')} icon={mdiBookOpenVariant} c="violet" />
        <Tile n={prog.length} l={t('Karşılaşılan kelime')} icon={mdiEyeOutline} c="blue" />
        <Tile n={todayNewCount(s)} l={t('Bugün öğrenilen')} icon={mdiStarFourPoints} c="violet" />
        <Tile n={dueIds(s).length} l={t('Tekrar bekleyen')} icon={mdiRepeat} c="orange" />
        <Tile n={acc === null ? '–' : `%${acc}`} l={t('Doğru cevap oranı')} icon={mdiBullseyeArrow} c="green" />
        <Tile n={wrong} l={t('Yanlış cevap')} icon={mdiCloseCircleOutline} c="red" />
      </section>

      <section className="card">
        <h2>{t('Öğrenme serisi')}</h2>
        <div className="row gap center-v"><span className="st-ic orange big-ic"><Icon path={mdiFire} size={30} /></span><div><b className="big">{t('{n} gün', { n: st.current })}</b><div className="muted small">{t('En uzun seri: {n} gün', { n: st.best })}</div></div></div>
      </section>

      <section className="card">
        <div className="row between chart-head"><h2>{period === 'all' ? t('Haftalık öğrenme') : t('Günlük öğrenme')}</h2><span className="muted small">{t('{n} yeni · {r} tekrar', { n: sumN, r: sumR })}</span></div>
        <svg className="chart" viewBox="0 0 280 130" role="img" aria-label={t('Seçilen dönemdeki yeni kelime ve tekrar sayıları')}>
          {buckets.map((bk, i) => {
            const hn = bk.n / max * 100, hr = bk.r / max * 100; const x = i * slot + (slot - bw) / 2;
            const last = i === buckets.length - 1;
            return <g key={bk.k}>
              <title>{t('{k}: {n} yeni, {r} tekrar', { k: bk.k, n: bk.n, r: bk.r })}</title>
              <rect x={x} y={110 - hn - hr} width={bw} height={hn + hr} rx={Math.min(4, bw / 3)} className="bar-track" />
              <rect x={x} y={110 - hn} width={bw} height={hn} rx={hn > 4 ? Math.min(4, bw / 3) : 1} className={last ? 'bar-new today' : 'bar-new'} />
              {(last || (buckets.length - 1 - i) % labelEvery === 0) && <text x={last && period !== 'week' ? x + bw : x + bw / 2} y={124} textAnchor={last && period !== 'week' ? 'end' : 'middle'} className="axis">{bk.label}</text>}
            </g>;
          })}
          <line x1="0" x2="280" y1="110.5" y2="110.5" className="baseline" />
        </svg>
        <div className="legend"><span><i className="sw new" />{t('Yeni kelime')}</span><span><i className="sw rev" />{t('Tekrar (cevap)')}</span><span className="muted">{t('en yüksek: {n}', { n: max })}</span></div>
      </section>

      <section className="card">
        <div className="row between"><h2>{t('Aktivite')}</h2><span className="muted small">{t('Son {n} hafta', { n: HEAT_WEEKS })}</span></div>
        <div className="heat" role="img" aria-label={t('Aktivite')}>{heat.map(h => <i key={h.k} className={h.future ? 'h-none' : `h${h.lvl}`} title={h.future ? undefined : t('{k}: {n} yeni, {r} tekrar', { k: h.k, n: h.n, r: h.r })} />)}</div>
        <div className="heat-legend muted small">{t('Az')} <i className="h1" /><i className="h2" /><i className="h3" /><i className="h4" /> {t('Çok')}</div>
      </section>

      <section className="card">
        <h2>{t('Haftalık ilerleme')}</h2>
        <table className="wk"><thead><tr><th></th><th>{t('Bu hafta')}</th><th>{t('Geçen hafta')}</th></tr></thead>
          <tbody>
            <tr><td>{t('Yeni kelime')}</td><td>{thisW.n}</td><td>{lastW.n}</td></tr>
            <tr><td>{t('Tekrar cevabı')}</td><td>{thisW.r}</td><td>{lastW.r}</td></tr>
            <tr><td>{t('Aktif gün')}</td><td>{thisW.active} / 7</td><td>{lastW.active} / 7</td></tr>
          </tbody></table>
        <p className="muted small">{t('Son 7 gün ile önceki 7 gün karşılaştırılır.')}</p>
      </section>

      <section className="card">
        <div className="row between"><h2>{t('Kelime ustalığı')}</h2><span className="muted small">{t('{n} / {t} kelime görüldü', { n: prog.length.toLocaleString(locale()), t: WORDS.length.toLocaleString(locale()) })}</span></div>
        <div className="mastery" role="img" aria-label={t('Kelime ustalığı')}>
          {mastery.filter(m => m.n > 0 && m.c !== 'new').map(m => <i key={m.c} className={`m-${m.c}`} style={{ flexGrow: m.n }} title={`${m.l}: ${m.n}`} />)}
        </div>
        <div className="m-legend">{mastery.map(m => <span key={m.c}><i className={`m-${m.c}`} />{m.l}<b>{m.n}</b></span>)}</div>
      </section>

      <section className="card">
        <h2>{t('En çok zorlandığın kategoriler')}</h2>
        {cats.length === 0
          ? <p className="muted">{t('Yeterli veri yok. Birkaç test çözdükten sonra burada görünecek.')}</p>
          : cats.map(x => <div key={x.c.id} className="status-row"><span className="cat-name">{catName(x.c.id)}</span><ProgressBar value={x.rate} label={catName(x.c.id)} /><b>%{Math.round(x.rate * 100)}</b></div>)}
        {cats.length > 0 && <p className="muted small">{t('Yüzde: o kategorideki cevapların yanlış oranı.')}</p>}
      </section>
    </div>
  );
}
const HEAT_WEEKS = 18;
type Period = 'week' | 'month' | 'all';
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);
function Tile({ n, l, icon, c }: { n: number | string; l: string; icon: string; c: string }) { return <div className="tile"><span className={`st-ic ${c}`}><Icon path={icon} size={20} /></span><b>{n}</b><span>{l}</span></div>; }
