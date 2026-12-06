import { useMemo, useState, useEffect } from 'react';
import DashHeader from '../../components/dash/DashHeader.jsx';
import StatCard from '../../components/dash/StatCard.jsx';
import { AreaChart, Bars, Donut, ChartLegend, SERIES } from '../../components/dash/Charts.jsx';
import Reveal from '../../components/common/Reveal.jsx';
import Icon from '../../components/common/Icon.jsx';
import Modal from '../../components/common/Modal.jsx';
import { useData } from '../../context/DataContext.jsx';
import { money } from '../../data/hotel.js';
import { reportsApi } from '../../lib/api.js';
import { useNow, useToday } from '../../lib/useNow.js';
const PERIODS = [
  { key: 'quarter', label: 'Quarter', months: 3 },
  { key: 'half', label: 'Half-year', months: 6 },
];
const RES_STATUSES = ['pending', 'confirmed', 'checked-in', 'checked-out', 'cancelled'];
const ROOM_STATUSES = ['available', 'occupied', 'reserved', 'cleaning', 'maintenance'];
const ROOM_FIELD = {
  available: 'availableRooms',
  occupied: 'occupiedRooms',
  reserved: 'reservedRooms',
  cleaning: 'cleaningRooms',
  maintenance: 'maintenanceRooms',
};
const REPORT_TYPES = [
  { key: 'occupancy', label: 'Occupancy' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'booking', label: 'Booking' },
  { key: 'guest', label: 'Guest' },
  { key: 'feedback', label: 'Feedback' },
  { key: 'maintenance', label: 'Maintenance' },
];
const reportTypeLabel = (t) => (REPORT_TYPES.find((x) => x.key === t) || {}).label || t || '—';
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const statusLabel = (s) => s.replace('-', ' ').replace(/^\w/, (c) => c.toUpperCase());
const monthShort = (iso) => {
  if (!iso) return '—';
  const d = new Date(`${String(iso).slice(0, 7)}-01T00:00:00Z`);
  if (Number.isNaN(d.valueOf())) return String(iso);
  return d.toLocaleDateString('en-US', { month: 'short' });
};

function downloadCsv(filename, rows) {
  const csv = rows
    .map((r) => r.map((cell) => {
      const s = String(cell ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const { reservations, rooms, feedback, invoices, notify } = useData();
  const now = useNow();
  const today = useToday();
  const longDate = now.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  const [period, setPeriod] = useState('half');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [liveData, setLiveData] = useState(null);
  const [metrics, setMetrics] = useState({ occupancy: null, revenue: null, booking: null, feedback: null });
  const [savedReports, setSavedReports] = useState([]);
  const [reportType, setReportType] = useState('occupancy');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [forecast, setForecast] = useState(null);
  const k = liveData?.kpis || null;
  const occupancySeries = liveData?.occupancySeries || null;
  const bookingSource = liveData?.bookingSource || null;
  const p = PERIODS.find((x) => x.key === period) || PERIODS[1];

  useEffect(() => {
    let active = true;
    reportsApi.dashboard(startDate || undefined, endDate || undefined).then((data) => {
      if (active && data && data.kpis) setLiveData(data);
    }).catch(() => {});
    Promise.all([
      reportsApi.occupancy(startDate || undefined, endDate || undefined).catch(() => null),
      reportsApi.revenue(startDate || undefined, endDate || undefined).catch(() => null),
      reportsApi.booking(startDate || undefined, endDate || undefined).catch(() => null),
      reportsApi.feedback().catch(() => null),
    ]).then(([occupancy, revenue, booking, feedback]) => {
      if (active) setMetrics({ occupancy, revenue, booking, feedback });
    });
    return () => { active = false; };
  }, [startDate, endDate]);

  const loadSavedReports = () => reportsApi.list().then(setSavedReports).catch(() => setSavedReports([]));
  useEffect(() => { loadSavedReports(); }, []);

  useEffect(() => {
    let active = true;
    reportsApi.forecast(14).then((data) => {
      if (active && data && Array.isArray(data.horizon)) setForecast(data);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const liveRevenue = metrics.revenue;
  const useLiveRevenue = !!liveRevenue && Array.isArray(liveRevenue.revenueByMonth) && liveRevenue.revenueByMonth.length > 0;
  const revenueBars = useMemo(() => {
    if (useLiveRevenue) {
      return (liveRevenue.months || []).map((label, i) => ({ label: monthShort(label), value: liveRevenue.revenueByMonth[i] }));
    }
    const now = new Date();
    const months = {};
    for (let i = p.months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months[`${d.getFullYear()}-${d.getMonth()}`] = { label: d.toLocaleString('en-US', { month: 'short' }), value: 0 };
    }
    for (const inv of invoices) {
      if ((inv.paymentStatus || inv.status) !== 'paid') continue;
      const d = new Date(inv.createdAt || inv.date || now);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (months[key]) months[key].value += Number(inv.totalAmount || inv.amount || 0);
    }
    return Object.keys(months).map((key) => months[key]);
  }, [invoices, p.months, useLiveRevenue, liveRevenue]);
  const periodRevenue = useMemo(() => revenueBars.reduce((s, r) => s + r.value, 0), [revenueBars]);
  const revenueDisplay = (v) => money(Math.round(v));

  // Revenue by room type comes from paid invoices (reservations only carry the
    // room link, never money) and the room type is resolved from the Rooms list.
    const revByType = useMemo(() => {
      const m = {};
      const typeOf = (inv) => {
        const roomId = inv.roomId;
        if (!roomId) return 'Unknown';
        const rid = typeof roomId === 'object' ? (roomId._id || roomId.id || roomId) : roomId;
        const room = rid ? rooms.find((rm) => (rm._id || rm.id) === String(rid)) : null;
        return room?.roomType || (typeof roomId === 'object' && roomId.roomType) || 'Unknown';
      };
      for (const inv of invoices) {
        if ((inv.paymentStatus || inv.status) !== 'paid') continue;
        const name = typeOf(inv);
        m[name] = (m[name] || 0) + Number(inv.totalAmount || inv.amount || 0);
      }
      return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
    }, [invoices, rooms]);
  const bookedTotal = useMemo(() => revByType.reduce((s, r) => s + r.value, 0), [revByType]);

  const resByStatus = useMemo(() => {
    const b = metrics.booking;
    if (b) {
      const counted = (b.confirmedBookings || 0) + (b.cancelledBookings || 0) + (b.checkedInBookings || 0) + (b.checkedOutBookings || 0);
      const pending = Math.max(0, (b.totalBookings || 0) - counted);
      return [
        { status: 'pending', count: pending },
        { status: 'confirmed', count: b.confirmedBookings || 0 },
        { status: 'checked-in', count: b.checkedInBookings || 0 },
        { status: 'checked-out', count: b.checkedOutBookings || 0 },
        { status: 'cancelled', count: b.cancelledBookings || 0 },
      ].filter((s) => s.count > 0);
    }
    const c = {};
    for (const r of reservations) c[r.bookingStatus || r.status] = (c[r.bookingStatus || r.status] || 0) + 1;
    return RES_STATUSES.filter((s) => c[s]).map((s) => ({ status: s, count: c[s] }));
  }, [metrics.booking, reservations]);

  const roomTotal = metrics.occupancy?.totalRooms ?? rooms.length;
  const roomsByStatus = useMemo(() => {
    const o = metrics.occupancy;
    if (o) {
      return ROOM_STATUSES.map((s) => ({ status: s, count: o[ROOM_FIELD[s]] || 0 }));
    }
    const c = {};
    for (const r of rooms) c[r.roomStatus || r.status] = (c[r.roomStatus || r.status] || 0) + 1;
    return ROOM_STATUSES.map((s) => ({ status: s, count: c[s] || 0 }));
  }, [metrics.occupancy, rooms]);

  const satByCat = useMemo(() => {
    const m = {};
    for (const f of feedback) (m[f.category] ||= []).push(f.rating);
    return Object.entries(m)
      .map(([label, arr]) => ({ label, count: arr.length, avg: arr.reduce((s, x) => s + x, 0) / arr.length }))
      .sort((a, b) => b.avg - a.avg);
  }, [feedback]);

  const exportPdf = async () => {
    try {
      const blob = await reportsApi.exportPdf(startDate || undefined, endDate || undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `luxurystay-report-${today}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Report exported as PDF.');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const exportCsv = () => {
    const rows = [
      ['LuxuryStay Hospitality — Performance report'],
      ['Generated', longDate],
      ['Period', p.label],
      [],
      ['Key metrics'],
      ['Occupancy (%)', k?.occupancy ?? ''],
      ['ADR ($)', k?.adr ?? ''],
      ['RevPAR ($)', k?.revpar ?? ''],
      ['Revenue MTD ($)', k?.revenueMTD ?? ''],
      ['Guest satisfaction (/5)', k?.satisfaction ?? ''],
      [],
      ['Revenue by month ($)'],
      ['Month', 'Revenue'],
      ...revenueBars.map((r) => [r.label, r.value.toFixed(2)]),
      ['Total', periodRevenue.toFixed(2)],
      [],
      ['Booked revenue by room type ($)'],
      ['Room type', 'Revenue'],
      ...revByType.map((r) => [r.label, r.value]),
      ['Total', bookedTotal],
      [],
      ['Reservations by status'],
      ['Status', 'Count'],
      ...resByStatus.map((r) => [statusLabel(r.status), r.count]),
      [],
      ['Room inventory by status'],
      ['Status', 'Count'],
      ...roomsByStatus.map((r) => [statusLabel(r.status), r.count]),
      [],
      ['Guest satisfaction by category'],
      ['Category', 'Reviews', 'Average rating'],
      ...satByCat.map((r) => [r.label, r.count, r.avg.toFixed(2)]),
    ];
    downloadCsv(`luxurystay-report-${period}-${today}.csv`, rows);
    notify('Report exported as CSV.');
  };

  const saveReport = async () => {
    setSaving(true);
    try {
      await reportsApi.create({
        reportType,
        reportTitle: `${p.label} performance report — ${longDate}`,
        reportDescription: startDate || endDate ? `${startDate || '…'} → ${endDate || 'today'}` : 'All time',
        reportData: {
          period,
          generated: new Date().toISOString(),
          kpis: k,
          occupancy: metrics.occupancy,
          revenue: metrics.revenue,
          booking: metrics.booking,
          feedback: metrics.feedback,
          revenueByMonth: revenueBars,
          revenueByRoomType: revByType,
        },
      });
      notify('Current report saved.');
      await loadSavedReports();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    try {
      await reportsApi.delete(confirmDelete);
      notify('Saved report deleted.');
      setConfirmDelete(null);
      await loadSavedReports();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <>
      <DashHeader title="Reports & Analytics" subtitle={`Performance summary · generated ${longDate}`}>
        <button className="btn btn--sm btn--outline" onClick={() => window.print()}><Icon name="print" size={15} /> Print</button>
        <button className="btn btn--sm" onClick={exportCsv}><Icon name="download" size={15} /> Export CSV</button>
        <button className="btn btn--sm" onClick={exportPdf}><Icon name="file" size={15} /> Export PDF</button>
      </DashHeader>

      <div className="dash-toolbar rep-toolbar">
        <div className="seg">
          {PERIODS.map((x) => (
            <button key={x.key} className={`seg__btn ${period === x.key ? 'is-active' : ''}`} onClick={() => setPeriod(x.key)}>{x.label}</button>
          ))}
        </div>
        <label className="field">
          <span className="field-label">From</span>
          <input className="input" type="date" max={today} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">To</span>
          <input className="input" type="date" max={today} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </label>
        <span className="rep-meta">Revenue this period · <strong>{revenueDisplay(periodRevenue)}</strong></span>
      </div>

      {k ? (
        <div className="kpi-grid">
          <StatCard label="Occupancy" value={k.occupancy} suffix="%" delta={k.occupancyDelta} icon="door" />
          <StatCard label="ADR" value={k.adr} prefix="$" delta={k.adrDelta} icon="trendingUp" />
          <StatCard label="RevPAR" value={k.revpar} prefix="$" delta={k.revparDelta} icon="chart" />
          <StatCard label="Revenue · MTD" value={k.revenueMTD} prefix="$" delta={k.revenueDelta} icon="receipt" />
          <StatCard label="Satisfaction" value={k.satisfaction} decimals={1} delta={k.satisfactionDelta} icon="star" />
        </div>
      ) : (
        <div className="dash-empty"><Icon name="chart" size={30} /><p>Live analytics couldn't be loaded. Check your connection and refresh.</p></div>
      )}

      <div className="dash-grid dash-grid--2" style={{ marginBottom: '1.5rem' }}>
        <Reveal as="section" className="panel">
          <div className="panel__head">
            <div>
              <h2 className="panel__title">Revenue</h2>
              <p className="panel__sub">{p.label} · in dollars{metrics.revenue ? ` · ${money(metrics.revenue.totalRevenue)} total paid` : ''}</p>
            </div>
            <span className="td-mut">{revenueDisplay(periodRevenue)} total</span>
          </div>
          <Bars data={revenueBars} height={240} format={revenueDisplay} />
        </Reveal>

        <Reveal as="section" className="panel" delay={0.08}>
          <div className="panel__head">
            <div>
              <h2 className="panel__title">Occupancy trend</h2>
              <p className="panel__sub">Last 14 days · currently {k ? `${k.occupancy}%` : '—'}</p>
            </div>
          </div>
          {k ? <AreaChart data={occupancySeries || []} height={240} labels={['-14d', '-10d', '-6d', '-3d', 'Today']} /> : <div className="dash-empty"><p>Unavailable.</p></div>}
        </Reveal>
      </div>

      <div className="dash-grid dash-grid--2" style={{ marginBottom: '1.5rem' }}>
        <Reveal as="section" className="panel panel--flush">
          <div className="panel__head" style={{ padding: '1.5rem 1.5rem 0' }}>
            <div><h2 className="panel__title">Booked revenue by room type</h2><p className="panel__sub">Total {money(bookedTotal)}</p></div>
          </div>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead><tr><th>Room type</th><th className="num">Revenue</th><th className="num">Share</th></tr></thead>
              <tbody>
                {revByType.map((r) => (
                  <tr key={r.label}>
                    <td className="td-strong">{r.label}</td>
                    <td className="num">{money(r.value)}</td>
                    <td className="num td-mut">{bookedTotal ? Math.round((r.value / bookedTotal) * 100) : 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>

        <Reveal as="section" className="panel" delay={0.08}>
          <div className="panel__head">
            <div><h2 className="panel__title">Booking source</h2><p className="panel__sub">Share of reservations</p></div>
          </div>
          {k ? (
            <div className="rep-donut">
              <Donut data={bookingSource} centerValue={`${bookingSource[0]?.value || 0}%`} centerLabel="Direct" />
              <ChartLegend items={bookingSource.map((b, i) => ({ label: b.label, value: b.value, suffix: '%', color: SERIES[i % SERIES.length] }))} />
            </div>
          ) : <div className="dash-empty"><p>Unavailable.</p></div>}
        </Reveal>
      </div>

      <div className="dash-grid dash-grid--2" style={{ marginBottom: '1.5rem' }}>
        <Reveal as="section" className="panel">
          <div className="panel__head">
            <div>
              <h2 className="panel__title">Demand forecast</h2>
              <p className="panel__sub">Next {forecast?.horizon?.length || 14} days · confirmed bookings + historical weekday demand</p>
            </div>
          </div>
          <Bars data={forecast?.horizon?.map((h) => ({ label: h.label, value: h.forecast })) || []} height={240} />
        </Reveal>

        <Reveal as="section" className="panel" delay={0.08}>
          <div className="panel__head">
            <div>
              <h2 className="panel__title">Pricing recommendation</h2>
              <p className="panel__sub">Optimized nightly rate vs. average base rate of {money(forecast?.baseRate || 0)}</p>
            </div>
          </div>
          {forecast?.recommendation ? (
            <div className="forecast-reco">
              <div className="forecast-reco__head">
                <Icon name="star" size={16} />
                <span className={`tag tag--${forecast.recommendation.level}`}>{forecast.recommendation.level}</span>
              </div>
              <p className="forecast-reco__title">{forecast.recommendation.title}</p>
              <p className="forecast-reco__text">{forecast.recommendation.text}</p>
            </div>
          ) : (
            <div className="dash-empty"><Icon name="chart" size={30} /><p>No forecast available yet.</p></div>
          )}
        </Reveal>
      </div>

      <div className="dash-grid dash-grid--3">
        <Reveal as="section" className="panel">
          <div className="panel__head"><div><h2 className="panel__title">Reservations</h2><p className="panel__sub">By status</p></div></div>
          <div className="rep-list">
            {resByStatus.map((r) => (
              <div className="rep-row" key={r.status}>
                <span className="rep-row__label">{statusLabel(r.status)}</span>
                <span className="rep-row__val">{r.count}</span>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal as="section" className="panel" delay={0.06}>
          <div className="panel__head"><div><h2 className="panel__title">Room inventory</h2><p className="panel__sub">{roomTotal} rooms</p></div></div>
          <div className="rep-list">
            {roomsByStatus.map((r) => {
              const pct = roomTotal ? Math.round((r.count / roomTotal) * 100) : 0;
              return (
                <div className="rep-row" key={r.status}>
                  <span className="rep-row__label">{statusLabel(r.status)}</span>
                  <div className="pbar" style={{ flex: 1 }}><div className="pbar__fill" style={{ width: `${pct}%` }} /></div>
                  <span className="rep-row__val">{r.count}</span>
                </div>
              );
            })}
          </div>
        </Reveal>

        <Reveal as="section" className="panel" delay={0.12}>
          <div className="panel__head"><div><h2 className="panel__title">Satisfaction</h2><p className="panel__sub">By category · {metrics.feedback ? `${metrics.feedback.totalFeedback || 0} reviews, ${metrics.feedback.averageRating || 0} overall` : 'overall average'}</p></div></div>
          <div className="rep-list">
            {satByCat.map((r) => (
              <div className="rep-row" key={r.label}>
                <span className="rep-row__label">{r.label}</span>
                <span className="rep-row__star"><Icon name="star" size={12} style={{ color: 'var(--brass)' }} /> {r.avg.toFixed(1)}</span>
                <span className="rep-row__val td-mut">{r.count}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>

      <Reveal as="section" className="panel panel--flush rep-saved-section" delay={0.12}>
        <div className="panel__head rep-saved-head">
          <div>
            <h2 className="panel__title">Saved reports</h2>
            <p className="panel__sub">Snapshots saved to the backend · {savedReports.length} on file</p>
          </div>
          <div className="rep-save">
            <select className="select select--dark" value={reportType} onChange={(e) => setReportType(e.target.value)} aria-label="Report type">
              {REPORT_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
            <button className="btn btn--sm" onClick={saveReport} disabled={saving}>
              <Icon name="plus" size={15} /> {saving ? 'Saving…' : 'Save current'}
            </button>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr><th>Title</th><th>Type</th><th>Period</th><th>Saved</th><th></th></tr>
            </thead>
            <tbody>
              {savedReports.map((r) => (
                <tr key={r._id || r.id}>
                  <td className="td-strong">{r.reportTitle}</td>
                  <td>{reportTypeLabel(r.reportType)}</td>
                  <td className="td-mut">{r.reportDescription || '—'}</td>
                  <td className="td-mut">{fmtDate(r.reportDate || r.createdAt)}</td>
                  <td className="num">
                    <div className="row-actions">
                      <button className="icon-btn icon-btn--danger" title="Delete saved report" aria-label="Delete saved report" onClick={() => setConfirmDelete(r._id || r.id)}><Icon name="trash" size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {savedReports.length === 0 && <div className="dash-empty"><Icon name="file" size={30} /><p>No saved reports yet. Save the current view to keep a snapshot.</p></div>}
        </div>
      </Reveal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete saved report?"
        subtitle="This permanently removes the snapshot from the backend."
        footer={<>
          <button className="btn btn--outline" onClick={() => setConfirmDelete(null)}>Keep report</button>
          <button className="btn btn--danger" onClick={doDelete}><Icon name="trash" size={15} /> Delete report</button>
        </>}
      >
        <p style={{ margin: 0, color: 'var(--ink-soft, #6b7280)', fontSize: '0.95rem' }}>Are you sure you want to delete this saved report? This action cannot be undone.</p>
      </Modal>
    </>
  );
}