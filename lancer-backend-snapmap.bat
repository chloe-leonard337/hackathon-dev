@echo off
REM ============================================================
REM  SnapMap - Lance le backend Stripe + le tunnel public
REM  A lancer sur le PC, a garder ouvert pendant la demo.
REM  Le telephone joint le backend via https://snapmap-cleo.loca.lt
REM ============================================================

set "ROOT=%~dp0"

echo Lancement du backend Stripe (port 4000)...
start "SnapMap - Backend Stripe" powershell -NoExit -Command "$env:NODE_TLS_REJECT_UNAUTHORIZED='0'; & '%ROOT%tools\node\node.exe' '%ROOT%appli\stripe-backend\server.js'"

echo Lancement du tunnel public (https://snapmap-cleo.loca.lt)...
start "SnapMap - Tunnel" powershell -NoExit -Command "$env:NODE_TLS_REJECT_UNAUTHORIZED='0'; & '%ROOT%tools\node\node.exe' '%ROOT%tools\node\node_modules\localtunnel\bin\lt.js' --port 4000 --subdomain snapmap-cleo"

echo.
echo ============================================================
echo  Deux fenetres ont ete ouvertes : Backend + Tunnel.
echo.
echo  URL publique : https://snapmap-cleo.loca.lt
echo  (doit correspondre a appli/src/environments/environment.ts)
echo.
echo  - Gardez les DEUX fenetres ouvertes pendant la demo.
echo  - Dans la fenetre Tunnel, verifiez la ligne :
echo        your url is: https://snapmap-cleo.loca.lt
echo    Si l'URL est differente (sous-domaine deja pris), prevenez-moi
echo    pour remettre la bonne URL dans l'app.
echo  - Pour tout arreter : fermez les deux fenetres.
echo ============================================================
echo.
pause
