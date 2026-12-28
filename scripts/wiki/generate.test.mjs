//
//  generate.test.mjs
//  Tests for generate.mjs. Run with:  node --test scripts/wiki/
//
//  The fixture (fixtures/HelpView.sample.swift) is a small HelpView that uses every helper the
//  generator reads, Swift string escapes, a multi-line literal, inline Markdown, and the five
//  reviews table. The expected Markdown below is exact. fixtures/Localizable.sample.xcstrings
//  translates every fixture string (real Spanish; "fr …" / "de …" placeholders).
//

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as G from './generate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixturePath = path.join(here, 'fixtures', 'HelpView.sample.swift');
const fixture = fs.readFileSync(fixturePath, 'utf8');

const SITE = 'https://dan-snelson.github.io/mezmorize-app/';
const DISCUSSIONS = 'https://github.com/dan-snelson/mezmorize-app/discussions';

const expected = {
	'Home.md': [
		'## What it is',
		'',
		'A *method* for "quotable" quotes.',
		'',
		'## Help',
		'',
		'- [The five reviews](The-Five-Reviews)',
		'- [Getting quotes in](Getting-Quotes-In)',
		'- [iCloud Sync](iCloud-Sync)',
		'- [Contact](Contact)',
		'',
		'## Links',
		'',
		`- [Mezmorize web site](${SITE})`,
		`- [Support](${SITE}support.html)`,
		'',
		'[Mezmorize](https://example.com/) on GitHub.com',
		'',
	].join('\n'),
	'The-Five-Reviews.md': [
		'| Review | When |',
		'| --- | --- |',
		'| Today | day added |',
		'| Next Week | 7 days |',
		'| Next Year | 365 days |',
		'',
		'Counted from the day you add it.',
		'',
	].join('\n'),
	'Getting-Quotes-In.md': [
		'## Capture',
		'',
		'1. Tap + (on a Mac, the **+** button).',
		'2. Save.',
		'',
		'- See [the site](https://example.com/) — it’s free.',
		'- A back\\slash and a tab:\there.',
		'',
		'<!-- -->',
		'',
		'- A second list right after the first.',
		'',
		'## Short form',
		'',
		'One paragraph only.',
		'',
		'## Details',
		'',
		'### What gets filled in',
		'',
		'First line of a multi-line literal,',
		'second line joined to this one.',
		'',
		'> **Note:** Never changes the schedule.',
		'',
	].join('\n'),
	'iCloud-Sync.md': 'Quotes sync through iCloud.\n',
	'Contact.md': 'Email us.\n',
	'_Sidebar.md': [
		'- [Home](Home)',
		'- [The five reviews](The-Five-Reviews)',
		'- [Getting quotes in](Getting-Quotes-In)',
		'- [iCloud Sync](iCloud-Sync)',
		'- [Contact](Contact)',
		`- [Discussions](${DISCUSSIONS})`,
		'',
	].join('\n'),
	'_Footer.md': `Generated from the app's in-app Help. Do not edit on GitHub. [Mezmorize web site](${SITE}) · [Discussions](${DISCUSSIONS})\n`,
};

test('fixture generates the exact Markdown for every page', () => {
	const files = G.generate(fixture, { Contact: 'Email us.\n' });
	assert.deepEqual(Object.keys(files).sort(), Object.keys(expected).sort());
	for (const [name, content] of Object.entries(expected)) assert.equal(files[name], content, name);
});

// Translations: the fixture catalog has real Spanish and "fr …" / "de …" placeholders.

const catalogPath = path.join(here, 'fixtures', 'Localizable.sample.xcstrings');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const staticPages = { Contact: 'Email us.\n' };
const localizedStatics = { es: { Contact: 'es email.\n' }, fr: { Contact: 'fr email.\n' }, de: { Contact: 'de email.\n' } };
const NOTE_ES = `*Traducción generada con IA y aún no revisada por una persona. ¿Ves algo que mejorar? [Cuéntanoslo](${G.TRANSLATION_URL}).*`;
const PAGE_END_ES = `\n---\n\n[Inicio](es-Home) · ${NOTE_ES}\n`;

const expectedEs = {
	'es-Home.md': [
		'## Qué es',
		'',
		'Un *método* para citas "memorables".',
		'',
		'## Ayuda',
		'',
		'- [Los cinco repasos](es-The-Five-Reviews)',
		'- [Añadir citas](es-Getting-Quotes-In)',
		'- [Sincronización con iCloud](es-iCloud-Sync)',
		'- [Contacto](es-Contact)',
		'',
		'## Enlaces',
		'',
		`- [Sitio web de Mezmorize](${SITE}es/)`,
		`- [Soporte](${SITE}es/support.html)`,
		'- [English](Home)',
		'',
		'[Mezmorize](https://example.com/) en GitHub.com',
		'',
		NOTE_ES,
		'',
	].join('\n'),
	'es-The-Five-Reviews.md': [
		'| Repaso | Cuándo |',
		'| --- | --- |',
		'| Hoy | día añadido |',
		'| Próxima semana | 7 días |',
		'| Próximo año | 365 días |',
		'',
		'Se cuenta desde el día en que la añades.',
		PAGE_END_ES,
	].join('\n'),
	'es-iCloud-Sync.md': `Las citas se sincronizan con iCloud.\n${PAGE_END_ES}`,
	'es-Contact.md': `es email.\n${PAGE_END_ES}`,
};

test('with a catalog, every language gets a translated copy of every page', () => {
	const files = G.generate(fixture, staticPages, { catalog, localizedStatics });
	const english = Object.keys(expected).filter((f) => !f.startsWith('_'));
	const langs = Object.keys(G.LANGUAGES);
	assert.deepEqual(langs, ['es', 'fr', 'de']);
	const want = [...Object.keys(expected), ...langs.flatMap((l) => english.map((f) => `${l}-${f}`))].sort();
	assert.deepEqual(Object.keys(files).sort(), want);
	for (const [name, content] of Object.entries(expectedEs)) assert.equal(files[name], content, name);
	assert.match(files['de-Getting-Quotes-In.md'], /^## de Capture\n\n1\. de Tap \+/);
	assert.match(files['fr-The-Five-Reviews.md'], /\| fr Next Week \| 7 jours \|/);
	assert.match(files['es-Getting-Quotes-In.md'], /\n> \*\*Nota:\*\* Nunca cambia el calendario\.\n/);
	assert.match(files['fr-Getting-Quotes-In.md'], /\n> \*\*Remarque :\*\* fr Never changes the schedule\.\n/);
	assert.match(files['de-Getting-Quotes-In.md'], /\n> \*\*Hinweis:\*\* de Never changes the schedule\.\n/);
});

test('with a catalog, English pages are unchanged and Home and the sidebar link each language', () => {
	const files = G.generate(fixture, staticPages, { catalog, localizedStatics });
	for (const name of ['The-Five-Reviews.md', 'Getting-Quotes-In.md', 'iCloud-Sync.md', 'Contact.md', '_Footer.md']) {
		assert.equal(files[name], expected[name], name);
	}
	assert.equal(files['Home.md'], expected['Home.md'].replace(
		'\n[Mezmorize](https://example.com/)',
		'\n## Languages\n\n- [Español](es-Home)\n- [Français](fr-Home)\n- [Deutsch](de-Home)\n\n[Mezmorize](https://example.com/)',
	));
	assert.equal(files['_Sidebar.md'], `${expected['_Sidebar.md']}\n[Español](es-Home) · [Français](fr-Home) · [Deutsch](de-Home)\n`);
});

test('a missing translation stops the run and names the language and key', () => {
	const copy = structuredClone(catalog);
	delete copy.strings['Capture'].localizations.fr;
	assert.throws(() => G.generate(fixture, staticPages, { catalog: copy, localizedStatics }), (error) => {
		assert.ok(error instanceof G.TranslationError);
		assert.match(error.message, /^fr: no translation for "Capture"$/);
		return true;
	});
	const missing = structuredClone(catalog);
	delete missing.strings['Short form'];
	assert.throws(() => G.generate(fixture, staticPages, { catalog: missing, localizedStatics }), /es: "Short form" is not in the string catalog/);
});

test('hand-written pages need a copy in every language, and nothing extra', () => {
	assert.throws(
		() => G.generate(fixture, staticPages, { catalog, localizedStatics: { ...localizedStatics, fr: {} } }),
		/wiki-static\/fr\/Contact\.md is missing/,
	);
	assert.throws(
		() => G.generate(fixture, staticPages, { catalog, localizedStatics: { ...localizedStatics, de: { Contact: 'x', Extra: 'y' } } }),
		/wiki-static\/de\/Extra\.md has no English page/,
	);
});

test('translator picks plural forms and keeps untranslatable keys', () => {
	const es = G.translator(catalog, 'es');
	assert.equal(es.plural(G.DAYS_KEY, 1), '1 día');
	assert.equal(es.plural(G.DAYS_KEY, 30), '30 días');
	assert.equal(G.translator(catalog, 'fr').plural(G.DAYS_KEY, 0), '0 jour');
	assert.equal(G.translator(catalog, 'de').plural(G.DAYS_KEY, 90), '90 Tage');
	assert.equal(es('Mezmorize'), 'Mezmorize');
	assert.throws(() => es.plural('Save.', 2), /es: no plural translation for "Save\."/);
});

/** Replace one line of the fixture and expect generation to fail on that line. */
function withLine(find, replace) {
	assert.ok(fixture.includes(find), `fixture contains ${find}`);
	return fixture.replace(find, replace);
}
const lineOf = (source, text) => source.split('\n').findIndex((l) => l.includes(text)) + 1;

test('an unknown helper fails and names the line', () => {
	const source = withLine('note("Never changes the schedule.")', 'callout("Never changes the schedule.")');
	assert.throws(() => G.generate(source), (error) => {
		assert.ok(error instanceof G.GenerateError);
		assert.equal(error.line, lineOf(source, 'callout('));
		assert.match(error.message, /unknown helper or view "callout"/);
		return true;
	});
});

test('string interpolation in Help content fails', () => {
	const source = withLine('"Save.",', '"Save \\(count).",');
	assert.throws(() => G.generate(source), /line \d+: string interpolation/);
});

test('a missing reviews array fails loudly', () => {
	const source = fixture.replace(/private let reviews[\s\S]*?\n {4}\]\n/, '');
	assert.throws(() => G.generate(source), /`reviews` array \(collection \+ days\) not found/);
});

test('ForEach over anything but reviews fails', () => {
	const source = withLine('ForEach(reviews, id: \\.collection)', 'ForEach(items, id: \\.self)');
	assert.throws(() => G.generate(source), /ForEach is only supported over `reviews`/);
});

test('#if around Help content fails', () => {
	const source = withLine('                    Divider()', '                    #if os(macOS)\n                    Divider()\n                    #endif');
	assert.throws(() => G.generate(source), /conditional compilation/);
});

test('a conditional Button is skipped, but conditional Help content fails', () => {
	assert.ok(fixture.includes('if let onGettingStarted {'));
	assert.doesNotMatch(Object.values(G.generate(fixture)).join('\n'), /Getting Started/);
	const source = withLine('                    Divider()', '                    if showsMore {\n                        paragraph("Sometimes.")\n                    }');
	assert.throws(() => G.generate(source), (error) => {
		assert.equal(error.line, lineOf(source, 'paragraph("Sometimes.")'));
		assert.match(error.message, /conditional Help content/);
		return true;
	});
});

test('helpers outside a section fail', () => {
	const source = withLine('paragraph("[Mezmorize]', 'subhead("Stray")\n                paragraph("[Mezmorize]');
	assert.throws(() => G.generate(source), /subhead outside a section/);
});

test('page names', () => {
	assert.equal(G.pageName('Getting quotes in'), 'Getting-Quotes-In');
	assert.equal(G.pageName('iCloud Sync'), 'iCloud-Sync');
	assert.equal(G.pageName('Why it is said to work'), 'Why-It-Is-Said-To-Work');
	assert.equal(G.collectionTitle('nextQuarter'), 'Next Quarter');
});

test('main writes the pages, replaces old ones, and writes nothing on failure', () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-generate-'));
	try {
		const out = path.join(dir, 'wiki');
		const statics = path.join(dir, 'static');
		fs.mkdirSync(out);
		fs.mkdirSync(statics);
		fs.writeFileSync(path.join(out, 'Old-Page.md'), 'stale\n');
		fs.writeFileSync(path.join(statics, 'Contact.md'), 'Email us.\n');
		for (const lang of Object.keys(G.LANGUAGES)) {
			fs.mkdirSync(path.join(statics, lang));
			fs.writeFileSync(path.join(statics, lang, 'Contact.md'), `${lang} email.\n`);
		}
		const args = ['--source', fixturePath, '--out', out, '--static', statics, '--catalog', catalogPath];
		const log = console.log;
		console.log = () => {};
		try {
			G.main(args);
		} finally {
			console.log = log;
		}
		const expectedFiles = Object.keys(G.generate(fixture, staticPages, { catalog, localizedStatics })).sort();
		assert.deepEqual(fs.readdirSync(out).sort(), expectedFiles);
		assert.equal(fs.readFileSync(path.join(out, 'Home.md'), 'utf8'), G.generate(fixture, staticPages, { catalog, localizedStatics })['Home.md']);
		assert.equal(fs.readFileSync(path.join(out, 'es-Contact.md'), 'utf8'), expectedEs['es-Contact.md']);

		const broken = path.join(dir, 'Broken.swift');
		fs.writeFileSync(broken, withLine('note("Never changes the schedule.")', 'callout("x")'));
		assert.throws(() => G.main(['--source', broken, ...args.slice(2)]), /Broken\.swift: line \d+: unknown helper/);
		assert.deepEqual(fs.readdirSync(out).sort(), expectedFiles);

		const thin = path.join(dir, 'Thin.xcstrings');
		const copy = structuredClone(catalog);
		delete copy.strings['Save.'].localizations.de;
		fs.writeFileSync(thin, JSON.stringify(copy));
		assert.throws(() => G.main([...args.slice(0, -1), thin]), /Thin\.xcstrings: de: no translation for "Save\."/);
		assert.deepEqual(fs.readdirSync(out).sort(), expectedFiles);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});
