function redirectCityAtlas() {
  if (location.hash === '#city-atlases') location.replace('../#city-atlases');
}

window.addEventListener('hashchange', redirectCityAtlas);
redirectCityAtlas();
