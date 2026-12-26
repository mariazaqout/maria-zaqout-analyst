-- Who gets the 500 retention calls?
-- Table: customers (IBM Telco sample, 7,043 rows). Runs in SQLite.

-- 1. Baseline: what a random list would find
SELECT COUNT(*) AS customers,
       SUM(Churn = 'Yes') AS left_company,
       ROUND(100.0 * AVG(Churn = 'Yes'), 1) AS churn_pct
FROM customers;

-- 2. The recommended call list: one readable rule, newest customers first
WITH call_list AS (
  SELECT customerID, tenure, MonthlyCharges, Churn
  FROM customers
  WHERE Contract = 'Month-to-month'
    AND InternetService = 'Fiber optic'
    AND TechSupport = 'No'
  ORDER BY tenure, customerID
  LIMIT 500
)
SELECT COUNT(*) AS calls,
       SUM(Churn = 'Yes') AS were_leaving,
       ROUND(100.0 * AVG(Churn = 'Yes'), 1) AS hit_rate_pct
FROM call_list;

-- 3. The price trap: compare churn by price inside each internet type
SELECT InternetService,
       CASE WHEN MonthlyCharges < 35.5  THEN '1: under 35.5'
            WHEN MonthlyCharges < 70.35 THEN '2: 35.5 to 70.35'
            WHEN MonthlyCharges < 89.85 THEN '3: 70.35 to 89.85'
            ELSE '4: 89.85 and up' END AS price_band,
       COUNT(*) AS customers,
       ROUND(100.0 * AVG(Churn = 'Yes'), 1) AS churn_pct
FROM customers
GROUP BY 1, 2
ORDER BY 1, 2;
