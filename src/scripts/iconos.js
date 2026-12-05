const weatherPaths = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  moon: '<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z"/>',
  cloud:
    '<path d="M7 16h11a4 4 0 0 0 0-8h-1a5 5 0 0 0-9-1 4.5 4.5 0 0 0-1 9z"/>',
  rain: '<path d="M7 14h11a4 4 0 0 0 0-8h-1a5 5 0 0 0-9-1 4.5 4.5 0 0 0-1 9zm1 3-2 4m7-4-2 4m7-4-2 4"/>',
  storm:
    '<path d="M7 14h11a4 4 0 0 0 0-8h-1a5 5 0 0 0-9-1 4.5 4.5 0 0 0-1 9zm6 0-3 5h4l-2 4"/>',
  snow: '<path d="M12 3v18M4 7l16 10M4 17 20 7M9 5l3 3 3-3m-6 14 3-3 3 3"/>',
};

function stepWeatherIcon(step) {
  if (step.forecast === 'cloudy') return 'cloud';
  if (!step.forecast || step.forecast === 'clear')
    return step.night ? 'moon' : 'sun';
  return step.forecast;
}

function weatherIcon(name) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.dataset.weather = name;
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('fill', 'none');
  icon.setAttribute('stroke', 'currentColor');
  icon.setAttribute('stroke-width', '1.8');
  icon.setAttribute('stroke-linecap', 'round');
  icon.setAttribute('stroke-linejoin', 'round');
  icon.innerHTML = weatherPaths[name] || weatherPaths.cloud;
  return icon;
}
