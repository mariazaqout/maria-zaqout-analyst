# Maria Zaqout: data and business analyst portfolio

Static site, no build step. Open `index.html` through any web server.

- `analysis/targeting.sql`: queries behind the "who do you call?" case
- `analysis/analysis.py`: compares the targeting rules and tests them on unseen customers
- `data/customers.json`: output of the script, used by the 3D plot

Data: IBM's public [Telco Customer Churn sample](https://github.com/IBM/telco-customer-churn-on-icp4d) (fictional company). Run `python analysis/analysis.py telco.csv data/customers.json` to rebuild.

Fonts: Bricolage Grotesque and IBM Plex Sans, both under the SIL Open Font License.
