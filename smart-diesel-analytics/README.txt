Smart Diesel Analytics
======================
A simple diesel fuel log and analytics dashboard.

Files
-----
index.html  - page structure
style.css   - styling (light and dark mode)
script.js   - logic: mileage (km/L), cost per km, low-mileage flags, chart, storage

How to run
----------
Double-click index.html (Chrome, Edge or Firefox). No installation needed.
Data is stored in the browser (localStorage).

How it works
------------
Mileage = distance since previous fill / litres filled (fill the tank full each time).
A fill more than 20% below the average km/L is flagged as low.
