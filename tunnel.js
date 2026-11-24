const localtunnel = require('localtunnel');
const https = require('https');

(async () => {
  try {
    const tunnel = await localtunnel({ port: 5000 });
    console.log(`\n🎉 =================================================`);
    console.log(`🌍 PUBLIC MOBILE ACCESS URL:`);
    console.log(`   ${tunnel.url}`);
    console.log(`====================================================\n`);

    // Get the tunnel bypass password (which is the server public IP)
    https.get('https://loca.lt/mytunnelpassword', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log(`🔑 MOBILE ONE-TIME ACCESS PASSWORD (if prompted on phone):`);
        console.log(`   ${data.trim()}`);
        console.log(`   (Just enter this password and click 'Submit' on phone once)\n`);
      });
    });

    tunnel.on('close', () => {
      console.log('Tunnel closed');
    });
    tunnel.on('error', (err) => {
      console.error('Tunnel error:', err);
    });
  } catch (err) {
    console.error('Failed to create tunnel:', err);
  }
})();
