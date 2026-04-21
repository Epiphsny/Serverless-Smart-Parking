# License Audit

> **Milestone:** M5 — Tech Stack Retrospective  
> **Date:** 2026-03-31

---

## Purpose

Document all third-party dependencies, their licenses, and compliance status. This is a professional practice required for any production software.

---

## License Compatibility

Our project uses: **ISC**

### Compatible Licenses

These licenses are compatible with our project license:

- MIT
- Apache 2.0
- BSD (2-clause, 3-clause)
- ISC
- Unlicense

### Potentially Incompatible Licenses

These require careful review:

- GPL (v2, v3) — Copyleft, may require open-sourcing derivative works
- LGPL — Less restrictive than GPL but still has requirements
- AGPL — Network copyleft, triggers on server use
- Commercial — May require purchased license

---

## Dependency Audit

### Production Dependencies

| Package | Version | License | Compatible? | Notes |
|---------|---------|---------|-------------|-------|
| @aws-sdk/client-cognito-identity-provider | ^3.x | Apache 2.0 | ✅ | Official AWS SDK v3 for Cognito authentication (ADR-002). Included in Lambda deployment packages. |
| @aws-sdk/client-lambda | ^3.x | Apache 2.0 | ✅ | For any Lambda-to-Lambda invocation (serverless functions). |
| openssl | 3.x (or latest) | Apache 2.0 | ✅ | Used in custom scripting for cryptography. OpenSSL 3.0+ relicensed under Apache 2.0 (previously dual OpenSSL/SSLeay). |
| aws-lambda | ^1.x (runtime) | Apache 2.0 (via AWS) | ✅ | Lambda runtime environment (provided by AWS; we bundle our own SDK for control). |
|wi26-prj08-cp-08-team2|1.0.0|ISC|✅|https://github.com/UNB-SWE4403/wi26-prj08-cp-08-team2|

### Development Dependencies

| Package | Version | License | Compatible? | Notes |
|---|---|---|---|---|
|adobe/css-tools|4.4.4|MIT|✅|https://github.com/adobe/css-tools|
|babel/code-frame|7.29.0|MIT|✅|https://github.com/babel/babel|
|babel/helper-validator-identifier|7.28.5|MIT|✅|https://github.com/babel/babel|
|babel/runtime|7.28.6|MIT|✅|https://github.com/babel/babel|
|testing-library/dom|10.4.1|MIT|✅|https://github.com/testing-library/dom-testing-library|
|testing-library/dom|8.20.1|MIT|✅|https://github.com/testing-library/dom-testing-library|
|testing-library/jest-dom|6.9.1|MIT|✅|https://github.com/testing-library/jest-dom|
|testing-library/react|13.4.0|MIT|✅|https://github.com/testing-library/react-testing-library|
|testing-library/user-event|14.6.1|MIT|✅|https://github.com/testing-library/user-event|
|types/aria-query|5.0.4|MIT|✅|https://github.com/DefinitelyTyped/DefinitelyTyped|
|types/prop-types|15.7.15|MIT|✅|https://github.com/DefinitelyTyped/DefinitelyTyped|
|types/react-dom|18.3.7|MIT|✅|https://github.com/DefinitelyTyped/DefinitelyTyped|
|types/react|18.3.28|MIT|✅|https://github.com/DefinitelyTyped/DefinitelyTyped|
|ansi-regex|5.0.1|MIT|✅|https://github.com/chalk/ansi-regex|
|ansi-styles|4.3.0|MIT|✅|https://github.com/chalk/ansi-styles|
|ansi-styles|5.2.0|MIT|✅|https://github.com/chalk/ansi-styles|
|aria-query|5.1.3|Apache-2.0|✅|https://github.com/A11yance/aria-query|
|aria-query|5.3.0|Apache-2.0|✅|https://github.com/A11yance/aria-query|
|array-buffer-byte-length|1.0.2|MIT|✅|https://github.com/inspect-js/array-buffer-byte-length|
|available-typed-arrays|1.0.7|MIT|✅|https://github.com/inspect-js/available-typed-arrays|
|call-bind-apply-helpers|1.0.2|MIT|✅|https://github.com/ljharb/call-bind-apply-helpers|
|call-bind|1.0.8|MIT|✅|https://github.com/ljharb/call-bind|
|call-bound|1.0.4|MIT|✅|https://github.com/ljharb/call-bound|
|chalk|4.1.2|MIT|✅|https://github.com/chalk/chalk|
|color-convert|2.0.1|MIT|✅|https://github.com/Qix-/color-convert|
|color-name|1.1.4|MIT|✅|https://github.com/colorjs/color-name|
|css.escape|1.5.1|MIT|✅|https://github.com/mathiasbynens/CSS.escape|
|csstype|3.2.3|MIT|✅|https://github.com/frenic/csstype|
|deep-equal|2.2.3|MIT|✅|https://github.com/inspect-js/node-deep-equal|
|define-data-property|1.1.4|MIT|✅|https://github.com/ljharb/define-data-property|
|define-properties|1.2.1|MIT|✅|https://github.com/ljharb/define-properties|
|dequal|2.0.3|MIT|✅|https://github.com/lukeed/dequal|
|dom-accessibility-api|0.5.16|MIT|✅|https://github.com/eps1lon/dom-accessibility-api|
|dom-accessibility-api|0.6.3|MIT|✅|https://github.com/eps1lon/dom-accessibility-api|
|dunder-proto|1.0.1|MIT|✅|https://github.com/es-shims/dunder-proto|
|es-define-property|1.0.1|MIT|✅|https://github.com/ljharb/es-define-property|
|es-errors|1.3.0|MIT|✅|https://github.com/ljharb/es-errors|
|es-get-iterator|1.1.3|MIT|✅|https://github.com/ljharb/es-get-iterator|
|es-object-atoms|1.1.1|MIT|✅|https://github.com/ljharb/es-object-atoms|
|for-each|0.3.5|MIT|✅|https://github.com/Raynos/for-each|
|function-bind|1.1.2|MIT|✅|https://github.com/Raynos/function-bind|
|functions-have-names|1.2.3|MIT|✅|https://github.com/inspect-js/functions-have-names|
|generator-function|2.0.1|MIT|✅|https://github.com/TimothyGu/generator-function|
|get-intrinsic|1.3.0|MIT|✅|https://github.com/ljharb/get-intrinsic|
|get-proto|1.0.1|MIT|✅|https://github.com/ljharb/get-proto|
|gopd|1.2.0|MIT|✅|https://github.com/ljharb/gopd|
|has-bigints|1.1.0|MIT|✅|https://github.com/ljharb/has-bigints|
|has-flag|4.0.0|MIT|✅|https://github.com/sindresorhus/has-flag|
|has-property-descriptors|1.0.2|MIT|✅|https://github.com/inspect-js/has-property-descriptors|
|has-symbols|1.1.0|MIT|✅|https://github.com/inspect-js/has-symbols|
|has-tostringtag|1.0.2|MIT|✅|https://github.com/inspect-js/has-tostringtag|
|hasown|2.0.2|MIT|✅|https://github.com/inspect-js/hasOwn|
|indent-string|4.0.0|MIT|✅|https://github.com/sindresorhus/indent-string|
|inherits|2.0.4|ISC|✅|https://github.com/isaacs/inherits|
|internal-slot|1.1.0|MIT|✅|https://github.com/ljharb/internal-slot|
|is-arguments|1.2.0|MIT|✅|https://github.com/inspect-js/is-arguments|
|is-array-buffer|3.0.5|MIT|✅|https://github.com/inspect-js/is-array-buffer|
|is-bigint|1.1.0|MIT|✅|https://github.com/inspect-js/is-bigint|
|is-boolean-object|1.2.2|MIT|✅|https://github.com/inspect-js/is-boolean-object|
|is-callable|1.2.7|MIT|✅|https://github.com/inspect-js/is-callable|
|is-date-object|1.1.0|MIT|✅|https://github.com/inspect-js/is-date-object|
|is-generator-function|1.1.2|MIT|✅|https://github.com/inspect-js/is-generator-function|
|is-map|2.0.3|MIT|✅|https://github.com/inspect-js/is-map|
|is-number-object|1.1.1|MIT|✅|https://github.com/inspect-js/is-number-object|
|is-regex|1.2.1|MIT|✅|https://github.com/inspect-js/is-regex|
|is-set|2.0.3|MIT|✅|https://github.com/inspect-js/is-set|
|is-shared-array-buffer|1.0.4|MIT|✅|https://github.com/inspect-js/is-shared-array-buffer|
|is-string|1.1.1|MIT|✅|https://github.com/inspect-js/is-string|
|is-symbol|1.1.1|MIT|✅|https://github.com/inspect-js/is-symbol|
|is-typed-array|1.1.15|MIT|✅|https://github.com/inspect-js/is-typed-array|
|is-weakmap|2.0.2|MIT|✅|https://github.com/inspect-js/is-weakmap|
|is-weakset|2.0.4|MIT|✅|https://github.com/inspect-js/is-weakset|
|isarray|2.0.5|MIT|✅|https://github.com/juliangruber/isarray|
|js-tokens|4.0.0|MIT|✅|https://github.com/lydell/js-tokens|
|loose-envify|1.4.0|MIT|✅|https://github.com/zertosh/loose-envify|
|lz-string|1.5.0|MIT|✅|https://github.com/pieroxy/lz-string|
|math-intrinsics|1.1.0|MIT|✅|https://github.com/es-shims/math-intrinsics|
|min-indent|1.0.1|MIT|✅|https://github.com/thejameskyle/min-indent|
|object-inspect|1.13.4|MIT|✅|https://github.com/inspect-js/object-inspect|
|object-is|1.1.6|MIT|✅|https://github.com/es-shims/object-is|
|object-keys|1.1.1|MIT|✅|https://github.com/ljharb/object-keys|
|object.assign|4.1.7|MIT|✅|https://github.com/ljharb/object.assign|
|picocolors|1.1.1|ISC|✅|https://github.com/alexeyraspopov/picocolors|
|possible-typed-array-names|1.1.0|MIT|✅|https://github.com/ljharb/possible-typed-array-names|
|pretty-format|27.5.1|MIT|✅|https://github.com/facebook/jest|
|react-dom|18.2.0|MIT|✅|https://github.com/facebook/react|
|react-is|17.0.2|MIT|✅|https://github.com/facebook/react|
|react|18.2.0|MIT|✅|https://github.com/facebook/react|
|redent|3.0.0|MIT|✅|https://github.com/sindresorhus/redent|
|regexp.prototype.flags|1.5.4|MIT|✅|https://github.com/es-shims/RegExp.prototype.flags|
|safe-regex-test|1.1.0|MIT|✅|https://github.com/ljharb/safe-regex-test|
|scheduler|0.23.2|MIT|✅|https://github.com/facebook/react|
|set-function-length|1.2.2|MIT|✅|https://github.com/ljharb/set-function-length|
|set-function-name|2.0.2|MIT|✅|https://github.com/ljharb/set-function-name|
|side-channel-list|1.0.0|MIT|✅|https://github.com/ljharb/side-channel-list|
|side-channel-map|1.0.1|MIT|✅|https://github.com/ljharb/side-channel-map|
|side-channel-weakmap|1.0.2|MIT|✅|https://github.com/ljharb/side-channel-weakmap|
|side-channel|1.1.0|MIT|✅|https://github.com/ljharb/side-channel|
|stop-iteration-iterator|1.1.0|MIT|✅|https://github.com/ljharb/stop-iteration-iterator|
|strip-indent|3.0.0|MIT|✅|https://github.com/sindresorhus/strip-indent|
|supports-color|7.2.0|MIT|✅|https://github.com/chalk/supports-color|
|util|0.12.5|MIT|✅|https://github.com/browserify/node-util|
|which-boxed-primitive|1.1.1|MIT|✅|https://github.com/inspect-js/which-boxed-primitive|
|which-collection|1.0.2|MIT|✅|https://github.com/inspect-js/which-collection|
|which-typed-array|1.1.20|MIT|✅|https://github.com/inspect-js/which-typed-array|
| @aws-sdk/client-cognito-identity-provider | ^3.x | Apache 2.0 | ✅ | Official AWS SDK v3 for Cognito authentication (ADR-002). Included in Lambda deployment packages. |
| @aws-sdk/client-lambda | ^3.x | Apache 2.0 | ✅ | For any Lambda-to-Lambda invocation (serverless functions). |
| openssl | 3.x (or latest) | Apache 2.0 | ✅ | Used in custom scripting for cryptography (as noted in your query). OpenSSL 3.0+ relicensed under Apache 2.0 (previously dual OpenSSL/SSLeay). |
| aws-lambda | ^1.x (runtime) | Apache 2.0 (via AWS) | ✅ | Lambda runtime environment (provided by AWS; we bundle our own SDK for control). |


---

## Tools for License Checking

Use these tools to generate dependency lists:

**Python:**
```bash
pip install pip-licenses
pip-licenses --format=markdown
```

**Node.js:**
```bash
npx license-checker --summary
npx license-checker --csv > licenses.csv
```

**Java/Maven:**
```bash
mvn license:third-party-report
```

---

## Compliance Issues

### Issues Found

None.


### No Issues

✅ All dependencies are compatible with our project license.

All AWS SDK dependencies and OpenSSL are licensed under Apache 2.0, which is fully compatible with our ISC project license. This supports our maintainability goal by keeping compliance overhead low while leveraging mature, vendor-supported components.

---

## Attestation

We have reviewed all third-party dependencies and confirm:

- [ x ] All production dependencies have compatible licenses
- [ x ] No GPL/AGPL dependencies are included (or we accept copyleft obligations)
- [ x ] No commercial licenses require payment for our use case
- [ x ] Attribution requirements are met (see below)

---

## Required Attributions

N/A
