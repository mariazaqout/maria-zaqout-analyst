"""Compare ways of choosing 500 retention calls. Usage: python analysis.py telco.csv out.json"""
import json, sqlite3, sys
import numpy as np, pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

d = pd.read_csv(sys.argv[1]); d["y"] = (d.Churn == "Yes").astype(int)
X = pd.get_dummies(d.drop(columns=["customerID", "Churn", "y", "TotalCharges"]), drop_first=True).astype(float)
model = lambda: make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000))
SEG = ["Contract", "InternetService", "TechSupport"]

# Each customer is scored by a model that never saw them (5-fold)
d["p"] = cross_val_predict(model(), X, d.y, cv=StratifiedKFold(5, shuffle=True, random_state=7), method="predict_proba")[:, 1]
rule = (d.Contract == "Month-to-month") & (d.InternetService == "Fiber optic") & (d.TechSupport == "No")
lists = {
    "pay":   d.sort_values(["MonthlyCharges", "customerID"], ascending=[False, True]).index[:500],
    "new":   d.sort_values(["tenure", "customerID"]).index[:500],
    "rule":  d[rule].sort_values(["tenure", "customerID"]).index[:500],
    "model": d.sort_values("p", ascending=False).index[:500],
}
hits = {k: int(d.y[v].sum()) for k, v in lists.items()}

# Fair test: choose the segment on one half, count hits on the other half, 200 times
rows = []
for s in range(200):
    a, b = train_test_split(d.index, test_size=.5, stratify=d.y, random_state=s)
    A, B = d.loc[a], d.loc[b]
    g = A.groupby(SEG).y.agg(["mean", "size"]); g = g[g["size"] >= 250]
    best = g["mean"].idxmax()
    inb = B[(B[SEG] == list(best)).all(axis=1)].sort_values(["tenure", "customerID"])
    m = model().fit(X.loc[a], A.y); pr = pd.Series(m.predict_proba(X.loc[b])[:, 1], b).sort_values(ascending=False)
    rows.append((best == ("Month-to-month", "Fiber optic", "No"), inb.y[:250].mean(), B.y[pr.index[:250]].mean(),
                 B.sort_values(["MonthlyCharges", "customerID"], ascending=[False, True]).y[:250].mean()))
r = np.array(rows, float)
fair = dict(same_segment=r[:, 0].mean(), rule=r[:, 1].mean(), model=r[:, 2].mean(), pay=r[:, 3].mean(),
            rule_range=np.percentile(r[:, 1], [5, 95]).tolist(), model_range=np.percentile(r[:, 2], [5, 95]).tolist())
out = dict(t=d.tenure.tolist(), m=(d.MonthlyCharges * 20).round().astype(int).tolist(),
           c=d.Contract.map({"Month-to-month": 0, "One year": 1, "Two year": 2}).tolist(), y=d.y.tolist(),
           lists={k: [int(i) for i in v] for k, v in lists.items()}, hits=hits)
json.dump(out, open(sys.argv[2], "w"), separators=(",", ":"))
print(json.dumps(dict(base=d.y.mean() * 500, hits=hits, fair=fair, rule_size=int(rule.sum())), indent=1))
