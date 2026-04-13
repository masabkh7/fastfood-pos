const net = require('net');

// Test: simulate what printToPrinter does
function testPrint(host, port, label) {
  return new Promise((resolve) => {
    const client = new net.Socket();
    client.setTimeout(2000);
    client.connect(port, host, () => {
      console.log(`[TEST] ${label}: Connected to ${host}:${port} ✓`);
      client.destroy();
      resolve({ success: true });
    });
    client.on('timeout', () => {
      client.destroy();
      resolve({ success: false, error: 'timeout' });
    });
    client.on('error', (err) => {
      resolve({ success: false, error: err.message });
    });
  });
}

async function main() {
  const kitchenHost = '192.168.0.101';
  const billHost = '192.168.0.102';
  const port = 9100;

  console.log('=== Printer Connection Test ===\n');

  const [kitchen, bill] = await Promise.all([
    testPrint(kitchenHost, port, 'KITCHEN'),
    testPrint(billHost, port, 'BILL'),
  ]);

  console.log('\n=== Summary ===');
  console.log('Kitchen:', kitchen.success ? '✓ Reachable' : `✗ ${kitchen.error}`);
  console.log('Bill:', bill.success ? '✓ Reachable' : `✗ ${bill.error}`);

  if (!kitchen.success || !bill.success) {
    console.log('\n⚠️  Printer(s) not reachable at the configured IPs.');
    console.log('Update IPs in: backend/config/printers.env');
    console.log(`Current IPs: Kitchen=${kitchenHost}, Bill=${billHost}`);
  }
}

main();
