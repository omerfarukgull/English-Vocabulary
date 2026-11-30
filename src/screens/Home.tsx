import { mdiCogOutline, mdiFire, mdiCheckBold, mdiCards, mdiRepeat, mdiClipboardCheckOutline, mdiTrophyOutline, mdiBellRingOutline, mdiPlayCircleOutline, mdiCalendarMonthOutline, mdiPlay, mdiChevronRight } from '@mdi/js';
import { CAT_HUE, FocusPicker, Icon, ProgressRing, WordImage } from '../components/ui';
import { addDays, dayKey, formatDayShort } from '../lib/date';
import { reminderDue } from '../lib/reminder';
import { dueIds, generalStatus, setFocusCat, streak, todayNewCount, useApp } from '../lib/store';
import GeneralTestCard from '../components/GeneralTest';
import { CATEGORIES, catName, ICONS, WORDS, type Word } from '../lib/data';
import { locale, t } from '../lib/i18n';
import type { Tab } from '../App';

export default function Home({ go, openSettings, startTest, startGeneral, replayToday, showDays }: { go: (t: Tab) => void; openSettings: () => void; startTest: () => void; startGeneral: () => void; replayToday: () => void; showDays: () => void }) {
  const s = useApp();
  const goal = s.settings.dailyGoal;
  const learnedToday = todayNewCount(s);
  const today = s.days[dayKey()];
  const reviewsToday = today?.reviews ?? 0;
  const due = dueIds(s).length;
  const total = Object.values(s.progress).filter(p => p.status === 'learned').length;
  const seen = Object.keys(s.progress).length;
  const st = streak(s);
  const pct = Math.min(100, Math.round((learnedToday / goal) * 100));
  const goalDone = learnedToday >= goal;
  const testDone = !!today?.testDone;
  const gen = generalStatus(s);
  const allDone = goalDone && due === 0 && (testDone || learnedToday === 0) && !gen.due;
  const dateStr = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });

  const week = Array.from({ length: 7 }, (_, i) => { const k = addDays(dayKey(), i - 6); const d = s.days[k]; return { k, on: !!d && (d.newWords > 0 || d.reviews > 0), today: i === 6 }; });
  const catCards = categoryCards(s.progress, s.settings.focusCat);
  const stepsDone = [goalDone, due === 0 && seen > 0, testDone].filter(Boolean).length;

  return (
    <div className="screen home">
      <header className="top">
        <div><div className="eyebrow">{dateStr}</div><h1>{t('Kelime Defterim')}</h1></div>
        <div className="top-r">
          <span className={`streak-pill${st.current ? '' : ' off'}`} title={t('Gün serisi')}><Icon path={mdiFire} size={18} />{st.current}</span>
          <button className="icon-btn boxed" onClick={openSettings} aria-label={t('Ayarlar')}><Icon path={mdiCogOutline} size={22} /></button>
        </div>
      </header>

      {reminderDue() && <div className="notice warn" role="status"><Icon path={mdiBellRingOutline} size={20} /><div><b>{t('Hatırlatma saatin geçti.')}</b><span className="small">{t('Bugünkü hedefe {n} kelime kaldı.', { n: goal - learnedToday })}</span></div></div>}
      {gen.due && <GeneralTestCard onStart={startGeneral} />}

      <section className="goal-hero">
        <div className="gh-main">
          <div className="gh-k">{t('Bugünkü Hedefin')}</div>
          <div className="gh-n"><b>{Math.min(learnedToday, 999)}</b><span>/ {t('{n} kelime', { n: goal })}</span></div>
          <div className="gh-s">{goalDone
            ? (learnedToday > goal ? t('+{n} ekstra', { n: learnedToday - goal }) : t('Tamamlandı'))
            : t('{n} kelime kaldı', { n: goal - learnedToday })}</div>
          {goalDone
            ? <div className="gh-done"><Icon path={mdiTrophyOutline} size={20} /> {t('Tebrikler! Bugünkü {n} kelime hedefini tamamladın.', { n: goal })}</div>
            : <button className="btn on-hero" onClick={() => go('learn')}><Icon path={mdiPlay} size={20} /> {learnedToday === 0 ? t('Yeni kelime öğren') : t('Öğrenmeye devam et')}</button>}
        </div>
        <ProgressRing value={learnedToday / goal} label={`%${pct}`} ariaLabel={t('Günlük ilerleme: %{n}', { n: pct })} />
      </section>

      <section className="card week">
        <div className="row between"><h2>{t('Bu hafta')}</h2><span className="muted small"><Icon path={mdiFire} size={15} className="fire" /> {t('{n} gün', { n: st.current })}</span></div>
        <div className="days">{week.map(d => (
          <div key={d.k} className={`day${d.on ? ' on' : ''}${d.today ? ' today' : ''}`}>
            <span>{formatDayShort(d.k)}</span>
            <i>{d.on ? <Icon path={mdiCheckBold} size={16} /> : Number(d.k.slice(8))}</i>
          </div>))}
        </div>
      </section>

      <section>
        <div className="row between sec-head"><h2>{t('Bugün yapılacaklar')}</h2><span className="muted small">{stepsDone} / 3</span></div>
        <ol className="todo">
          <li className={`card${goalDone ? ' done' : ''}`}>
            <span className="st-ic violet"><Icon path={goalDone ? mdiCheckBold : mdiCards} size={22} /></span>
            <div><b>{t('{n} yeni kelime öğren', { n: goal })}</b><span className="muted small">{goalDone ? t('Tamamlandı') : t('{n} kelime kaldı', { n: goal - learnedToday })}</span>
              {!goalDone && <div className="mini-bar"><i style={{ width: `${pct}%` }} /></div>}</div>
            {!goalDone && <button className="icon-btn" onClick={() => go('learn')} aria-label={t('Başla')}><Icon path={mdiChevronRight} size={24} /></button>}
          </li>
          <li className={`card${due === 0 ? ' done' : ''}`}>
            <span className="st-ic orange"><Icon path={due === 0 ? mdiCheckBold : mdiRepeat} size={22} /></span>
            <div><b>{t('Tekrarları tamamla')}</b><span className="muted small">{due === 0 ? (seen ? t('Şu an bekleyen tekrar yok') : t('Önce birkaç kelime öğren')) : t('{n} kelime tekrar bekliyor', { n: due })}</span></div>
            {due > 0 && <button className="btn small warm" onClick={() => go('review')}>{t('Tekrar yap')}</button>}
          </li>
          <li className={`card${testDone ? ' done' : ''}`}>
            <span className="st-ic green"><Icon path={testDone ? mdiCheckBold : mdiClipboardCheckOutline} size={22} /></span>
            <div><b>{t('Günün testini çöz')}</b><span className="muted small">{testDone ? t('Tamamlandı') : learnedToday ? t('Bugünün kelimelerinden {n} soru', { n: 20 }) : t('Bugün kelime öğrendikten sonra açılır')}</span></div>
            {!testDone && learnedToday > 0 && <button className="btn small primary" onClick={startTest}>{t('Teste başla')}</button>}
          </li>
          {gen.due && <li className="card">
            <span className="st-ic blue"><Icon path={mdiClipboardCheckOutline} size={22} /></span>
            <div><b>{t('Haftalık genel testi çöz')}</b><span className="muted small">{t('Haftada bir zorunlu')}</span></div>
            <button className="btn small primary" onClick={startGeneral}>{t('Teste başla')}</button>
          </li>}
        </ol>
        {allDone && seen > 0 && <p className="success-msg">{t('Bugünlük her şey tamam. Yarın görüşmek üzere!')}</p>}
      </section>

      <section>
        <div className="row between sec-head"><h2>{t('Kategoriler')}</h2><span className="muted small">{t('Dokun ve o konudan öğren')}</span></div>
        <div className="cats">{catCards.map(c => (
          <button key={c.id} className={`cat${c.id === s.settings.focusCat ? ' on' : ''}`} style={{ ['--h' as string]: CAT_HUE[c.id] ?? 210 } as React.CSSProperties}
            onClick={() => { setFocusCat(c.id); go('learn'); }}>
            {c.rep ? <WordImage word={c.rep} size={44} hideLabel /> : <span className="cat-ph" />}
            <b>{catName(c.id)}</b>
            <span className="small">{c.seen} / {c.total}</span>
            <span className="mini-bar"><i style={{ width: `${c.pct}%` }} /></span>
          </button>))}
        </div>
      </section>

      <section className="stat-row">
        <div className="mini"><b>{reviewsToday}</b><span>{t('Bugünkü tekrar')}</span></div>
        <div className="mini"><b>{total}</b><span>{t('Öğrenilen toplam')}</span></div>
        <div className="mini"><b>{st.best}</b><span>{t('En uzun seri')}</span></div>
      </section>

      <section className="card replay-card">
        <h2>{t('Öğrendiklerini tekrar et')}</h2>
        <p className="muted small">{learnedToday > 0 ? t('Bugün öğrendiğin {n} kelimeyi, öğrenirken olduğu gibi kart kart yeniden gözden geçir.', { n: learnedToday }) : t('Bugün henüz kelime öğrenmedin. Önceki günlerin kelimelerine "Günlerim" bölümünden ulaşabilirsin.')}</p>
        <div className="replay-btns">
          {learnedToday > 0 && <button className="btn primary block" onClick={replayToday}><Icon path={mdiPlayCircleOutline} size={20} /> {t('Bugünü tekrar et ({n})', { n: learnedToday })}</button>}
          <button className="btn block" onClick={showDays} disabled={seen === 0}><Icon path={mdiCalendarMonthOutline} size={20} /> {t('Tüm günlerim')}</button>
        </div>
      </section>

      <section className="card">
        <FocusPicker value={s.settings.focusCat} onChange={setFocusCat} />
        <p className="muted small" style={{ margin: '8px 0 0' }}>{s.settings.focusCat
          ? t('Yeni kelimeler yalnızca "{c}" kategorisinden gelir. Tekrar ekranında da kategori seçebilirsin.', { c: catName(s.settings.focusCat) })
          : t('Yeni kelimeler tüm kategorilerden karışık gelir. Belirli bir konuya odaklanmak için kategori seç.')}</p>
      </section>

      {!gen.due && <GeneralTestCard onStart={startGeneral} />}

      <section className="quick">
        <button className="btn primary" onClick={() => go('learn')}>{t('Yeni kelime öğren')}</button>
        <button className="btn" onClick={() => go('review')} disabled={seen === 0}>{t('Tekrar yap')}</button>
        <button className="btn" onClick={startTest} disabled={learnedToday === 0}>{t('Günün testi')}</button>
      </section>
    </div>
  );
}

/** Kategori kartları: seçili kategori önce, sonra en çok ilerlenenler. */
function categoryCards(progress: Record<string, unknown>, focus: string) {
  const by = new Map<string, { total: number; seen: number; rep?: Word }>();
  for (const w of WORDS) {
    const e = by.get(w.cat) ?? { total: 0, seen: 0 };
    e.total++; if (progress[w.id]) e.seen++;
    if (!e.rep && ICONS[w.id]) e.rep = w;
    by.set(w.cat, e);
  }
  return CATEGORIES.filter(c => by.has(c.id)).map(c => { const e = by.get(c.id)!; return { id: c.id, ...e, pct: Math.round(e.seen / e.total * 100) }; })
    .sort((a, b) => (b.id === focus ? 1 : 0) - (a.id === focus ? 1 : 0) || b.pct - a.pct);
}
