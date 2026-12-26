# On-device news translation

The optional Chinese news view uses BrowserMT Bergamot Translator 0.4.9 and the Mozilla Firefox Translations English to Simplified Chinese model set 2.2. The Mozilla Public License 2.0 applies to these components. A copy is in MPL-2.0.txt. All rights and credits remain with their respective authors.

* BrowserMT sources and license are available at https://github.com/browsermt/bergamot-translator and in https://registry.npmjs.org/@browsermt/bergamot-translator/-/bergamot-translator-0.4.9.tgz .
* Model files are the original, unmodified public model and vocabularies. See https://github.com/mozilla/translations#trained-models for model information. Individual sources and checksums are recorded in src/news-translation.json.
* The full modified translator-worker.js ships in assets/news-engine. Star Latitude uses Windows-compatible file URLs, exports the local worker class and reduces batch and workspace sizes. The public build script tools/stage-news-engine.py reproduces these changes from the upstream worker. No other engine or model files have been changed.
* To reproduce the package, run python tools/stage-news-engine.py --fetch in the repository root. Offline builds can supply the original verified files with --source DIRECTORY. The app does not download a translator or transmit the user's own data for translation.
* News and quotations belong to their authors. The original English article remains authoritative. Local machine translation may contain inaccuracies.
