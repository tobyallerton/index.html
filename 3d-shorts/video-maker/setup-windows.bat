@echo off
cd /d "%~dp0"
where py >nul 2>nul && (set PY=py -3) || (set PY=python)
%PY% -m venv .venv || goto bad
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\python -m pip install -r requirements.txt || goto bad
.venv\Scripts\python -m playwright install chromium || goto bad
echo.
echo READY. Next: open a terminal in this folder and type:  video new my-product
pause
exit /b 0
:bad
echo.
echo SETUP DID NOT FINISH. Check that Python 3.10 to 3.13 is installed from python.org, then run this again.
pause
exit /b 1
