/* The games and where to get each one. The home page and the About page in Pivot both read this list: change a link here and it changes in both.
   clip: img/<id>.mp4 plays in place of the picture.
   play: opens in the browser. Empty for CityRunner on purpose: its browser version has every city unlocked, and the apps sell them. apple / google: store page. Leave google empty while a game is in closed testing: testers can then ask to join, if testerEmail is set. */
window.PLAYFITS = {
  testerEmail: 'cityrunner.landmarkrun@gmail.com',   /* where Google Play tester requests go. It is visible to everyone. Empty: the page says "coming soon" */
  owner: 'playfits.app', year: 2026,
  linkedin: 'https://www.linkedin.com/in/dan-zinkin/',   /* shown in About me on the home page */
  games: [
    { id: 'tokenrush', name: 'Token Rush', play: 'https://playfits.app/TokenRush/', apple: '', google: '',
      line: 'Build the backbone of AI across the United States.',
      clip: true, about: 'A strategy game. Open data centers, lay fiber between cities and outlast the busts, against three rivals who want the same customers. About 40 minutes, or 3 hours for the long game.',
      needs: 'Computer, or iPad held sideways' },
    { id: 'pivot', name: 'Pivot', play: 'https://playfits.app/Pivot/', apple: 'https://apps.apple.com/app/id6834337603', google: '', testing: true,
      line: 'Four words in a chain. Find the missing links.',
      clip: true, about: 'A daily word puzzle. Each word leads to the next by a common phrase or a second meaning: Water, Plant, Factory, Products. One new chain a day, the same for everyone.',
      needs: 'Phone, tablet or computer' },
    { id: 'cityrunner', name: 'CityRunner', play: '', apple: 'https://apps.apple.com/app/id6806808248', google: 'https://play.google.com/store/apps/details?id=uk.co.zinkin.cityrunner',
      line: 'Run the great cities, then rebuild their landmarks.',
      clip: true, about: 'An endless runner through real cities. Dodge the traffic, collect the pieces, and finish each street with a 60-second puzzle that puts a monument back together.',
      needs: 'Phone or tablet' },
  ],
};
/* Where a game can be had, as [words, address]. An app store does not allow links to the other store inside an app, so an app passes its own platform and gets only that one. */
window.PLAYFITS.links = function (g, platform) {
  var out = [], P = window.PLAYFITS;
  if (g.play) out.push(['Play in browser', g.play]);
  if (g.apple && platform !== 'android') out.push(['App Store', g.apple]);
  if (platform !== 'ios') {
    if (g.google) out.push(['Google Play', g.google]);
    else if (g.testing) out.push(P.testerEmail
      ? ['Test it on Google Play', 'mailto:' + P.testerEmail + '?subject=' + encodeURIComponent('Google Play tester: ' + g.name) + '&body=' + encodeURIComponent('Please add me as a tester for ' + g.name + '.\n\nThe Google account I use on Google Play: ')]
      : ['Google Play: coming soon', '']);
  }
  return out;
};
