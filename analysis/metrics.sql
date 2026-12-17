-- Store percentage points as published (0.27 means 0.27%, not 27%).
CREATE VIEW bank_month AS
SELECT *, volume * technical_decline_pct / 100.0 AS estimated_td,
       volume * business_decline_pct / 100.0 AS estimated_bd,
       100.0 * technical_decline_pct AS td_per_10k
FROM observed;

CREATE VIEW month_extract AS
SELECT month, COUNT(*) AS observed_banks,
       SUM(volume) AS volume, SUM(estimated_td) AS estimated_td,
       SUM(estimated_bd) AS estimated_bd,
       100.0 * SUM(estimated_td) / SUM(volume) AS td_pct
FROM bank_month GROUP BY month;

-- Compare the same banks in adjacent months; entrants/exits are not treated as zeros.
CREATE VIEW matched_bank_pair AS
SELECT now.month, now.bank_id,
       now.volume AS v1, prior.volume AS v0,
       now.technical_decline_pct AS r1, prior.technical_decline_pct AS r0,
       SUM(now.volume) OVER (PARTITION BY now.month) AS total_v1,
       SUM(prior.volume) OVER (PARTITION BY now.month) AS total_v0
FROM bank_month AS now JOIN bank_month AS prior
  ON now.bank_id = prior.bank_id
 AND prior.month = STRFTIME('%Y-%m', now.month || '-01', '-1 month');

-- Symmetric decomposition: rate effect plus volume-share effect equals the matched rate change.
CREATE VIEW month_decomposition AS
SELECT month, COUNT(*) AS matched_banks,
       SUM(v0 * r0 / total_v0) AS prior_rate_pct,
       SUM(v1 * r1 / total_v1) AS current_rate_pct,
       100.0 * SUM((v1 * 1.0 / total_v1 + v0 * 1.0 / total_v0) / 2.0 * (r1-r0)) AS rate_effect_bp,
       100.0 * SUM((r1+r0) / 2.0 * (v1 * 1.0 / total_v1 - v0 * 1.0 / total_v0)) AS mix_effect_bp,
       CAST(SUM(v0) AS INTEGER) AS matched_prior_volume,
       CAST(SUM(v1) AS INTEGER) AS matched_current_volume
FROM matched_bank_pair GROUP BY month;

-- A persistent signal is relative to a chosen threshold, not an outage diagnosis.
CREATE VIEW recent_watch AS
SELECT t.month, t.bank_id, COUNT(h.month) AS observed_months,
       SUM(CASE WHEN h.technical_decline_pct >= 0.50 THEN 1 ELSE 0 END) AS at_or_above_half_pct
FROM bank_month t LEFT JOIN bank_month h ON t.bank_id = h.bank_id
  AND h.month BETWEEN STRFTIME('%Y-%m', t.month || '-01', '-5 months') AND t.month
GROUP BY t.month, t.bank_id;
