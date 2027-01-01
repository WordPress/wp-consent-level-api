'use strict';
/**
 * Set consent_type as passed by localize_script, and trigger a hook so geo ip scripts can alter it as needed.
 * It's set on document ready, so the consent management plugin can first add an event listener.
 *
 *
 * Edit: chronologically it seems difficult to create a sort of filter for the consent type.
 * Let's change it so cookiebanners are just required to set it, if it's not available, we use a default, as defined here.
 *
 * This way, if a consent management plugin does not define a consenttype, the one passed here will be used, and it will still work.
 *
 *
 */

window.wp_consent_api_fallback_type = consent_api.consent_type;
window.wp_consent_api_waitfor_consent_hook = consent_api.waitfor_consent_hook;

//the names from before 2.2.0 keep working
consent_api_alias('wp_fallback_consent_type', 'wp_consent_api_fallback_type');
consent_api_alias('waitfor_consent_hook', 'wp_consent_api_waitfor_consent_hook');
consent_api_alias('wp_consent_type', 'wp_consent_api_type');
consent_api_link_type_events('wp_consent_type_defined', 'wp_consent_api_type_defined');

/**
 * Warn developers once about an old name, if WP_DEBUG is on.
 *
 * @param {string} old_name
 * @param {string} new_name
 */
function consent_api_deprecated(old_name, new_name) {
	consent_api.warned = consent_api.warned || {};
	if ( !consent_api.debug || consent_api.warned[old_name] ) return;
	consent_api.warned[old_name] = true;
	console.warn('WP Consent API: ' + old_name + ' is deprecated since version 2.2.0. Use ' + new_name + ' instead.');
}

/**
 * Make two names of a window variable share one value.
 *
 * @param {string} old_name
 * @param {string} new_name
 */
function consent_api_alias(old_name, new_name) {
	const is_fixed = function(name) {
		const property = Object.getOwnPropertyDescriptor(window, name);
		return !!property && !property.configurable;
	};
	const value = typeof window[new_name] !== 'undefined' ? window[new_name] : window[old_name];
	//a variable declared with 'var' can't be redefined. In that case the new name follows the old one.
	const alias = is_fixed(old_name) ? new_name : old_name;
	const target = alias === old_name ? new_name : old_name;
	if ( typeof window[old_name] !== 'undefined' ) consent_api_deprecated(old_name, new_name);
	if ( window[target] !== value ) window[target] = value;
	if ( is_fixed(alias) ) {
		window[alias] = value;
		return;
	}
	const warn = function() {
		if ( alias === old_name ) consent_api_deprecated(old_name, new_name);
	};
	Object.defineProperty(window, alias, {
		configurable: true,
		enumerable: true,
		get: function() {
			warn();
			return window[target];
		},
		set: function(new_value) {
			warn();
			window[target] = new_value;
		}
	});
}

/**
 * Fire the other name when a consent management plugin fires one of the two, so it doesn't matter which one a plugin listens to.
 *
 * @param {string} old_name
 * @param {string} new_name
 */
function consent_api_link_type_events(old_name, new_name) {
	const fired = {};
	let is_passing_on = false;
	const link = function(name, other_name) {
		document.addEventListener(name, function(event) {
			if ( is_passing_on ) return;
			if ( name === old_name ) consent_api_deprecated(old_name, new_name);
			//the plugin fires both names itself.
			if ( fired[other_name] ) {
				fired[other_name] = false;
				return;
			}
			fired[name] = true;
			is_passing_on = true;
			consent_api_dispatch(other_name, event.detail);
			is_passing_on = false;
		});
	};
	link(old_name, new_name);
	link(new_name, old_name);
}

/**
 * Fire an event on the document.
 *
 * @param {string} name
 * @param {*} detail
 */
function consent_api_dispatch(name, detail) {
	let event;
	try {
		// For modern browsers except IE:
		event = new CustomEvent(name, {detail: detail});
	} catch (err) {
		// If IE 11 (or 10 or 9...?)
		event = document.createEvent('Event');
		event.initEvent(name, true, true);
		event.detail = detail;
	}
	document.dispatchEvent(event);
}

/**
 * Check if a specific service has consent
 * @param {string} service
 */
function wp_has_service_consent(service) {
	//Check if it's in the consented services cookie
	let consented_services = consent_api_get_consented_services(consent_api.cookie_prefix);

	if ( !Object.prototype.hasOwnProperty.call( consented_services, service ) ){
		if ( consent_api_has_legacy_service_denial( service ) ) {
			return false;
		}
		//default to the category
		const category = wp_get_service_category(service);
		return wp_has_consent( category );
	} else {
		return consented_services[service];
	}
}
/**
 * Check if a specific service is denied
 * @param {string} service
 */
function wp_is_service_denied( service ) {
	//Check if it's in the consented services cookie
	let consented_services = consent_api_get_consented_services(consent_api.cookie_prefix);

	if ( !Object.prototype.hasOwnProperty.call( consented_services, service ) ){
		return consent_api_has_legacy_service_denial( service );
	} else {
		return !consented_services[service];
	}
}

/**
 * Set consent for a specific service
 * @param {string} service
 * @param {boolean} consented
 */
function wp_set_service_consent( service, consented ){
	let consented_services = consent_api_get_consented_services(consent_api.cookie_prefix);
	const previous_value = consented_services[service];
	consented_services[service] = consented;
	consent_api_set_cookie(consent_api.cookie_prefix + '_consented_services', JSON.stringify(consented_services));

	//do not trigger a change event if nothing has changed.
	if ( previous_value === consented ) return;

	consent_api_dispatch('wp_consent_api_status_change_service', { service: service, value: consented });
}


/**
 * Check if a user has given consent for a specific category.
 *
 * @param {string} category The item to check consent against.
 */
function wp_has_consent(category) {
	let has_consent = false;
	let consent_type;
    //a script can replace the alias for the old name with its own value.
    const old_type = Object.getOwnPropertyDescriptor(window, 'wp_consent_type');
    const new_type = Object.getOwnPropertyDescriptor(window, 'wp_consent_api_type');
    if ( old_type && typeof old_type.value !== "undefined" && (!new_type || new_type.configurable) ) {
        consent_type = old_type.value;
    } else if ( typeof (window.wp_consent_api_type) !== "undefined" ){
        consent_type = window.wp_consent_api_type;
    }  else {
        consent_type = window.wp_consent_api_fallback_type
    }

    let cookie_value = consent_api_get_cookie(consent_api.cookie_prefix + '_' + category);
    if ( !consent_type ) {
        //if consent_type is not set, there's no consent management, we should return true to activate all cookies
        has_consent = true;
    } else if (consent_type.indexOf('optout') !== -1 && cookie_value === '') {
        //if it's opt out and no cookie is set we should also return true,
        //unless the visitor denied this category before the site got its own prefix
		has_consent = !consent_api_has_legacy_denial(category);
    } else {
        //all other situations, return only true if value is allow
		has_consent = (cookie_value === 'allow');
    }

    return has_consent;
}

/**
 * Retrieve the category of a registered service
 *
 * @param {string} service
 * @returns {string}
 */
function wp_get_service_category( service ) {
	// Check if services array exists and is valid
	if (!consent_api.services || !Array.isArray(consent_api.services)) {
		return 'marketing';
	}

	let services = consent_api.services;
	for (let i = 0; i < services.length; i++) {
		if (services[i] &&
			services[i].name === service &&
			services[i].category) {
			return services[i].category;
		}
	}
	return 'marketing';
}

/**
 * Set cookie by consent type.
 *
 * @param {string} name The cookie name to set.
 * @param {string} value The cookie value to set.
 */
function consent_api_set_cookie(name, value) {
    let secure = ";secure";
	let days = consent_api.cookie_expiration;
	let date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
	let expires = ";expires=" + date.toGMTString();

    if (window.location.protocol !== "https:") secure = '';

    document.cookie = name + "=" + value + secure + expires + ";path=/";
}

/**
 * Retrieve a cookie by name.
 *
 * @param {string} name The name of the cookie to get data from.
 */
function consent_api_get_cookie(name) {
    name = name + "=";
    var cookies = window.document.cookie.split(';');

    for (var i = 0; i < cookies.length; i++) {
        var cookie = cookies[i].trim();
        if ( cookie.indexOf(name) === 0 )
            return cookie.substring(name.length, cookie.length);
    }

    //If we get to this point, that means the cookie wasn't found, we return an empty string.
    return "";
}

/**
 * Retrieve the stored choices per service.
 * PHP's setcookie() url-encodes the JSON, while consent_api_set_cookie() stores it as is, so both formats are read.
 *
 * @param {string} prefix The cookie prefix.
 * @returns {Object} The choices, keyed by service name.
 */
function consent_api_get_consented_services(prefix) {
	let value = consent_api_get_cookie(prefix + '_consented_services');
	try {
		//unencoded JSON starts with a bracket, so a leading % means the value was encoded by PHP, which writes a space as +
		if ( value.charAt(0) === '%' ) {
			value = decodeURIComponent(value.replace(/\+/g, ' '));
		}
		const services = JSON.parse(value);
		return services && typeof services === 'object' ? services : {};
	} catch (e) {
		return {};
	}
}

/**
 * Check if a category was denied under the shared cookie prefix, used before this site got its own prefix.
 * Only a denial is taken over: an 'allow' may have been given on another site.
 *
 * @param {string} category The consent category.
 * @returns {boolean}
 */
function consent_api_has_legacy_denial(category) {
	if ( !consent_api.legacy_cookie_prefix ) {
		return false;
	}
	return consent_api_get_cookie(consent_api.legacy_cookie_prefix + '_' + category) === 'deny';
}

/**
 * Check if a service was denied under the shared cookie prefix.
 * A choice made on this site for the category of the service is newer, so it replaces the old denial.
 *
 * @param {string} service The service name.
 * @returns {boolean}
 */
function consent_api_has_legacy_service_denial(service) {
	if ( !consent_api.legacy_cookie_prefix ) {
		return false;
	}
	if ( consent_api_get_cookie(consent_api.cookie_prefix + '_' + wp_get_service_category(service)) !== '' ) {
		return false;
	}
	let services = consent_api_get_consented_services(consent_api.legacy_cookie_prefix);
	return Object.prototype.hasOwnProperty.call(services, service) && !services[service];
}

/**
 * Set a new consent category value.
 *
 * @param {string} category The consent category to update.
 * @param {string} value The value to update the consent category to.
 */
function wp_set_consent(category, value) {
	if (value !== 'allow' && value !== 'deny') return;
	var previous_value = consent_api_get_cookie(consent_api.cookie_prefix + '_' + category);
	consent_api_set_cookie(consent_api.cookie_prefix + '_' + category, value);

	//do not trigger a change event if nothing has changed.
	if ( previous_value === value ) return;

	var changedConsentCategory = [];
	changedConsentCategory[category] = value;
	//a listener can change consent again. That change waits here, so both events arrive in the order of the changes.
	consent_api.changes = consent_api.changes || [];
	consent_api.changes.push([{ category: category, value: value }, changedConsentCategory]);
	if ( consent_api.changes.length > 1 ) return;
	while ( consent_api.changes.length > 0 ) {
		consent_api_dispatch('wp_consent_api_status_change', consent_api.changes[0][0]);
		//deprecated since 2.2.0, kept for plugins that listen to the old name.
		consent_api_dispatch('wp_listen_for_consent_change', consent_api.changes[0][1]);
		consent_api.changes.shift();
	}
}



