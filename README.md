# The street: Maria Zaqout, data and business analyst

A street of businesses, each with a problem. Look at it the way everyone does, or the way an analyst does.

- `src/`: Three.js scene, page logic and the café profit model (`maths.js`)
- `analysis/targeting.sql`, `analysis/analysis.py`: the phone company case, including a test on unseen customers
- `app.js`: built from `src/` with `cd src && npm install && npm run build`

The café is invented and its assumptions are shown on the page. The phone company uses IBM's public [Telco Customer Churn sample](https://github.com/IBM/telco-customer-churn-on-icp4d), a fictional company. Run `python analysis/analysis.py telco.csv out.json` to repeat it.

Fonts: Gabarito and Onest, both under the SIL Open Font License. 3D: Three.js, MIT License.
