(function () {
	'use strict';

	if (window.__rexSensitiveMediaPatch) return;
	window.__rexSensitiveMediaPatch = true;

	const DROP_KEY = /interstitial|media_?visibility|sensitive_?media/i;
	const SENSITIVE_FLAG = /^possibly_?sensitive$/i;
	// Гейт по сырой строке: без него scrub гоняется на каждом JSON.parse страницы.
	const MARKER = /interstitial|media_?visibility|sensitive_?media|possibly_?sensitive/i;

	function scrub(root) {
		if (!root || typeof root !== 'object') return root;

		const stack = [root];
		while (stack.length > 0) {
			const node = stack.pop();
			for (const key of Object.keys(node)) {
				const value = node[key];
				if (DROP_KEY.test(key)) {
					Reflect.deleteProperty(node, key);
				} else if (SENSITIVE_FLAG.test(key)) {
					Reflect.set(node, key, false);
				} else if (value && typeof value === 'object') {
					stack.push(value);
				}
			}
		}

		return root;
	}

	const nativeParse = JSON.parse;
	JSON.parse = function (source, reviver) {
		const data = nativeParse.call(this, source, reviver);
		if (typeof source === 'string' && MARKER.test(source)) scrub(data);
		return data;
	};

	const nativeJson = Response.prototype.json;
	Response.prototype.json = function () {
		const response = this;
		return nativeJson.call(response).then((data) => {
			if (isXApiResponse(response.url)) scrub(data);
			return data;
		});
	};

	function isXApiResponse(url) {
		return !!url && (url.indexOf('/i/api/') !== -1
			|| /^https:\/\/api\.(?:x|twitter)\.com\//.test(url));
	}
})();
