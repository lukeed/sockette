const test = require('tape');
const fn = require('..');

test('exports', t => {
	t.is(typeof fn, 'function', 'exports a function');
	t.end();
});

test('reconnect after close', t => {
	t.plan(4);

	let instances = [];
	global.WebSocket = class {
		constructor(url) {
			this.url = url;
			instances.push(this);
		}
		close(code) {
			if (this.onclose) this.onclose({ code: code || 1000 });
		}
		send() {}
	};

	let maximum = 0;
	const ws = new fn('ws://localhost:3000', {
		timeout: 10,
		maxAttempts: 3,
		onmaximum: () => maximum++,
	});

	t.is(instances.length, 1, 'opens an initial connection');

	ws.close();
	ws.reconnect();

	setTimeout(() => {
		t.is(instances.length, 2, 'reconnects after an intentional close');
		t.is(maximum, 0, 'does not call onmaximum');

		ws.close(4000);
		setTimeout(() => {
			t.is(instances.length, 2, 'does not auto-reconnect after close(4000)');
		}, 30);
	}, 30);
});
