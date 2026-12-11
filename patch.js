
(function () {
	console.log("Re X loaded");

	function removeInterstitialAction(obj, seen = new WeakSet()) {
		// Avoid nulls, falsy, etc...
		if (!obj || typeof obj !== 'object' || seen.has(obj)) {
			return;
		}
		seen.add(obj);

		if (obj instanceof Array) {
			// Handle arrays by iterating through all children for eg tweet arrays in timeline
			for (const child of obj) {
				removeInterstitialAction(child, seen);
			}
			return;
		}

		// X checks whether "blurred_image_interstitial" is present, not just
		// whether its nested "interstitial_action" is present. Remove the whole
		// interstitial (and the nested action for older X versions), then keep
		// navigating through the tree.
		for (const key of ['media_visibility_results', 'mediaVisibilityResults']) {
			const mediaVisibilityResults = obj[key];
			if (mediaVisibilityResults && typeof mediaVisibilityResults === 'object') {
				const blurredImageInterstitial = mediaVisibilityResults.blurred_image_interstitial;
				if (blurredImageInterstitial && typeof blurredImageInterstitial === 'object') {
					delete blurredImageInterstitial.interstitial_action;
				}
				delete mediaVisibilityResults.blurred_image_interstitial;
			}
		}

		for (const child of Object.values(obj)) {
			removeInterstitialAction(child, seen);
		}
	}

	const originalParse = JSON.parse;
	JSON.parse = function (...args) {
		const data = originalParse.apply(this, args);
		removeInterstitialAction(data);
		return data;
	};

	const originalFetch = window.fetch;
	window.fetch = async function (...args) {
		const response = await originalFetch.apply(this, args);

		// Store the original .json() method bound to this response
		const originalJson = response.json.bind(response);

		// Override .json()
		response.json = async function () {
			const data = await originalJson();
			removeInterstitialAction(data);
			return data;
		};

		return response;
	};
})();
