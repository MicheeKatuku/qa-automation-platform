# Image CI : l'image officielle Playwright + Microsoft Edge, absent de l'image officielle.
# Utilisée par Jenkins, dont les conteneurs tournent sans droits root (installer Edge exige apt).
# Sa version DOIT suivre celle de @playwright/test : voir docs/manuel (manuel technique, chapitre 9 « Mettre à jour les versions »).
FROM mcr.microsoft.com/playwright:v1.65.2-noble
RUN npx --yes playwright@1.65.2 install msedge && rm -rf /root/.npm
