import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import Notice from "../components/Notice.jsx";
import { today, thisMonth, rupees } from "../utils.js";

export default function CustomerDashboard() {
  const { api } = useAuth();
  const [plans, setPlans] = useState([]);
  const [subs, setSubs] = useState([]);
  const [bill, setBill] = useState(null);
  const [month, setMonth] = useState(thisMonth());
  const [startDate, setStartDate] = useState(today());
  const [pauseDate, setPauseDate] = useState({});
  const [msg, setMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const flash = (type, text) => setMsg({ type, text });

  const load = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([api("/plans"), api("/subscriptions/mine")]);
      setPlans(p);
      setSubs(s);
    } catch (e) {
      flash("error", e.message);
    }
  }, [api]);

  const loadBill = useCallback(async () => {
    try {
      setBill(await api(`/bill?month=${month}`));
    } catch (e) {
      flash("error", e.message);
    }
  }, [api, month]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadBill();
  }, [loadBill]);

  const act = async (fn, okText) => {
    setSubmitting(true);
    try {
      await fn();
      flash("ok", okText);
      await load();
      await loadBill();
    } catch (e) {
      flash("error", e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const subscribe = (planId) => {
    if (!startDate) {
      flash("error", "Please select a start date");
      return;
    }
    act(() => api("/subscriptions", { method: "POST", body: { planId, startDate } }), "Subscribed successfully");
  };

  const pause = (id) => {
    const dateToPause = pauseDate[id];
    if (!dateToPause) return;
    act(async () => {
      await api(`/subscriptions/${id}/pause`, { method: "POST", body: { date: dateToPause } });
      setPauseDate((prev) => ({ ...prev, [id]: "" }));
    }, "Day paused");
  };

  const resume = (id, date) =>
    act(() => api(`/subscriptions/${id}/resume`, { method: "POST", body: { date } }), "Day resumed");

  const cancel = (id) => {
    if (!window.confirm("Are you sure you want to cancel this subscription?")) return;
    act(() => api(`/subscriptions/${id}/cancel`, { method: "POST" }), "Subscription cancelled");
  };

  return (
    <div className="stack">
      <h1>Your tiffin</h1>
      <Notice msg={msg} />

      <section>
        <h2>My subscriptions</h2>
        {subs.length === 0 && <p className="muted">No subscriptions yet. Pick a plan below to start.</p>}
        <div className="grid">
          {subs.map((s) => {
            const minPause = s.startDate > today() ? s.startDate : today();
            const pausedList = [...(s.pausedDates || [])].sort();
            return (
              <article className="card" key={s._id}>
                <h3>
                  {s.plan?.name} <small className={`tag ${s.plan?.type}`}>{s.plan?.type}</small>
                </h3>
                <p className="muted">Cook: {s.cook?.name || "Cook"} · {s.startDate} to {s.endDate}</p>
                <p>{s.mealsPerDay} meal(s)/day at {rupees(s.pricePerMeal)}</p>
                <p>
                  <strong>{s.status === "cancelled" ? "Cancelled" : s.expired ? "Expired" : "Active"}</strong>
                </p>
                {s.status === "active" && !s.expired && (
                  <>
                    <div className="row">
                      <input
                        type="date"
                        min={minPause}
                        max={s.endDate}
                        value={pauseDate[s._id] || ""}
                        onChange={(e) => setPauseDate({ ...pauseDate, [s._id]: e.target.value })}
                      />
                      <button
                        className="btn"
                        disabled={submitting || !pauseDate[s._id]}
                        onClick={() => pause(s._id)}
                      >
                        Pause this day
                      </button>
                    </div>
                    {pausedList.length > 0 && (
                      <p className="chips">
                        Paused:{" "}
                        {pausedList.map((d) => {
                          const isPast = d < today();
                          return isPast ? (
                            <span key={d} className="chip chip-past" title="Past paused day">{d}</span>
                          ) : (
                            <button
                              key={d}
                              className="chip"
                              disabled={submitting}
                              title="Click to resume"
                              onClick={() => resume(s._id, d)}
                            >
                              {d} ✕
                            </button>
                          );
                        })}
                      </p>
                    )}
                    <button
                      className="btn ghost danger"
                      disabled={submitting}
                      onClick={() => cancel(s._id)}
                    >
                      Cancel subscription
                    </button>
                  </>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section>
        <div className="row between">
          <h2>Monthly bill</h2>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
        <div className="card">
          {bill && bill.lines.length === 0 && (
            <p className="muted">No delivered meals in {month}. You are billed only for meals actually delivered.</p>
          )}
          {bill && bill.lines.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Days delivered</th>
                  <th>Meals</th>
                  <th>Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {bill.lines.map((l, idx) => (
                  <tr key={l.subscription || idx}>
                    <td>{l.planName}</td>
                    <td>{l.daysDelivered}</td>
                    <td>{l.mealsDelivered}</td>
                    <td>{rupees(l.pricePerMeal)}</td>
                    <td>{rupees(l.total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>Total</td>
                  <td>{rupees(bill.grandTotal)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </section>

      <section>
        <div className="row between">
          <h2>Available plans</h2>
          <label className="inline">
            Start on{" "}
            <input
              type="date"
              min={today()}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </label>
        </div>
        <div className="grid">
          {plans.map((p) => {
            const validMenu = (p.weeklyMenu || []).filter((m) => m.items && m.items.trim());
            return (
              <article className="card" key={p._id}>
                <h3>
                  {p.name} <small className={`tag ${p.type}`}>{p.type}</small>
                </h3>
                <p className="muted">By {p.cook?.name || "Cook"}</p>
                <p>{rupees(p.pricePerMeal)} per meal · {p.mealsPerDay}/day · {p.durationDays} days</p>
                {validMenu.length > 0 && (
                  <ul className="menu">
                    {validMenu.map((m) => (
                      <li key={m.day}>
                        <b>{m.day}</b> {m.items}
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  className="btn"
                  disabled={submitting}
                  onClick={() => subscribe(p._id)}
                >
                  Subscribe
                </button>
              </article>
            );
          })}
          {plans.length === 0 && <p className="muted">No plans published yet.</p>}
        </div>
      </section>
    </div>
  );
}
