function noop() {}

export default function (url, opts) {
	opts = opts || {};

	var ws, num=0, timer, closed=false, $={};
	var max = opts.maxAttempts || Infinity;

	$.open = function () {
		closed = false;
		ws = new WebSocket(url, opts.protocols || []);

		ws.onmessage = opts.onmessage || noop;

		ws.onopen = function (e) {
			(opts.onopen || noop)(e);
			num = 0;
		};

		ws.onclose = function (e) {
			e.code === 1e3 || e.code === 1001 || e.code === 1005 || $.reconnect(e);
			(opts.onclose || noop)(e);
		};

		ws.onerror = function (e) {
			(e && e.code==='ECONNREFUSED') ? $.reconnect(e) : (opts.onerror || noop)(e);
		};
	};

	$.reconnect = function (e) {
		// An event means this is an automatic attempt, which an
		// intentional `close()` must suppress. A bare `reconnect()`
		// call is a manual request to start over (see README).
		if (closed && e) return;
		closed = false;
		if (timer) return;
		if (num++ < max) {
			timer = setTimeout(function () {
				timer = void 0;
				(opts.onreconnect || noop)(e);
				$.open();
			}, opts.timeout || 1e3);
		} else {
			(opts.onmaximum || noop)(e);
		}
	};

	$.json = function (x) {
		ws.send(JSON.stringify(x));
	};

	$.send = function (x) {
		ws.send(x);
	};

	$.close = function (x, y) {
		closed = true;
		timer = clearTimeout(timer);
		ws.close(x || 1e3, y);
	};

	$.open(); // init

	return $;
}
