/* Boots & Booze progress report.
   Reads window.BBREPORT_DATA from data.js. Do not put figures in this file. */
(function () {
  'use strict';

  var TOKEN = /\{\{([a-zA-Z0-9]+)\}\}/g;

  function isBlank(value) {
    return value == null || (typeof value === 'string' && value.trim() === '');
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function appendUnbroken(node, text, pattern) {
    var source = String(text);
    var flags = pattern.flags.indexOf('g') === -1 ? pattern.flags + 'g' : pattern.flags;
    var re = new RegExp(pattern.source, flags);
    var last = 0;
    var match;
    while ((match = re.exec(source))) {
      if (match.index > last) node.appendChild(document.createTextNode(source.slice(last, match.index)));
      var word = el('span', 'nowrap');
      word.textContent = match[0].replace(/-/g, '\u2011');
      node.appendChild(word);
      last = match.index + match[0].length;
      if (!match[0].length) break;
    }
    if (last < source.length) node.appendChild(document.createTextNode(source.slice(last)));
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function showError(message) {
    var box = document.getElementById('report-error');
    var report = document.getElementById('report');
    if (report) {
      clear(report);
      report.hidden = true;
    }
    if (!box) return;
    box.hidden = false;
    box.textContent = message;
  }

  function formatCount(n) {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(n);
  }

  /* A view total is a finite number >= 0, or null (pending). Anything else is a mistake to fix. */
  function readCount(value) {
    if (value === null || typeof value === 'undefined') {
      return { state: 'pending' };
    }
    if (typeof value === 'number' && isFinite(value) && value >= 0) {
      return { state: 'value', value: value };
    }
    return {
      state: 'invalid',
      message: 'Enter a number or null. No quotes, and no guessed figure.'
    };
  }

  function countNode(reading) {
    if (reading.state === 'value') return document.createTextNode(formatCount(reading.value));
    if (reading.state === 'invalid') return el('span', 'invalid', reading.message);
    return el('span', 'pending', 'Pending');
  }

  function rangeText(period) {
    if (!period) return '';
    var start = isBlank(period.start) ? '' : String(period.start).trim();
    var end = isBlank(period.end) ? '' : String(period.end).trim();
    if (start && end) return start + ' \u2013 ' + end;
    return start || end;
  }

  function isDraft(text) {
    return typeof text === 'string' && /^\s*\[Brian\b/i.test(text);
  }

  function changeBetween(before, after) {
    if (!before || !after || before.state !== 'value' || after.state !== 'value') {
      return { kind: 'pending' };
    }
    if (before.value === 0) {
      if (after.value === 0) {
        return { kind: 'flat', sentence: 'No change from the posting period.' };
      }
      return {
        kind: 'undefined',
        sentence: 'Percent change is not defined, because the posting-period total is zero.'
      };
    }
    var raw = ((after.value - before.value) / before.value) * 100;
    var rounded = Math.round(raw * 10) / 10;
    if (rounded === 0) {
      return { kind: 'flat', sentence: 'No change from the posting period.' };
    }
    var abs = Math.abs(rounded);
    var digits = Math.round(abs * 10) % 10 === 0 ? String(Math.round(abs)) : abs.toFixed(1);
    var pctText = digits + '%';
    var kind = rounded > 0 ? 'up' : 'down';
    var word = kind === 'up' ? 'Up ' : 'Down ';
    return {
      kind: kind,
      pctText: pctText,
      sentence: word + pctText + ' from the posting period.'
    };
  }

  function changeInfo(data) {
    var reported = data.postHalt && data.postHalt.instagramViewsChange;
    if (typeof reported === 'number' && isFinite(reported) && reported !== 0) {
      var pctText = (Math.round(Math.abs(reported) * 10) / 10).toFixed(1) + '%';
      var kind = reported > 0 ? 'up' : 'down';
      var word = kind === 'up' ? 'Up ' : 'Down ';
      return { kind: kind, pctText: pctText, sentence: word + pctText + ' from the posting period.' };
    }
    return changeBetween(
      readCount(data.postingPeriod && data.postingPeriod.views),
      readCount(data.postHalt && data.postHalt.views)
    );
  }

  function tokenResult(name, data, change) {
    var posting = data.postingPeriod || {};
    var halt = data.postHalt || {};
    if (name === 'postingViews') return countToken(readCount(posting.views));
    if (name === 'postHaltViews') return countToken(readCount(halt.views));
    if (name === 'postingRange') return textOrPending(rangeText(posting));
    if (name === 'postHaltRange') return textOrPending(rangeText(halt));
    if (name === 'changeSentence') {
      if (change.kind === 'pending') return { pending: true };
      return { text: change.sentence };
    }
    if (name === 'postingNonFollowerShare') return shareToken(posting.viewsShareNonFollowers);
    if (name === 'postHaltNonFollowerShare') return shareToken(halt.viewsShareNonFollowers);
    if (name === 'postingNonFollowerAbout' || name === 'postHaltNonFollowerViews') {
      var nonFollowerPair = pairedViewText(
        viewFigure(posting, 'viewsFromNonFollowers', 'viewsShareNonFollowers'),
        viewFigure(halt, 'viewsFromNonFollowers', 'viewsShareNonFollowers')
      );
      var nonFollowerText = name === 'postingNonFollowerAbout' ? nonFollowerPair.left : nonFollowerPair.right;
      if (!nonFollowerText) return { pending: true };
      return { text: nonFollowerText };
    }
    if (name === 'postHaltNonFollowerChange') return signedShareToken(halt.instagramNonFollowerChange);
    var plain = {
      client: data.client,
      audience: data.audience,
      author: data.author,
      studio: data.studio,
      place: data.place,
      platform: data.platform,
      handoffFirm: data.handoffFirm,
      handoffDate: data.handoffDate,
      followUpDate: data.followUpDate,
      authorRole: data.authorRole
    };
    if (Object.prototype.hasOwnProperty.call(plain, name)) {
      return textOrPending(plain[name]);
    }
    return { text: '{{' + name + '}}' };
  }

  function aboutCount(views, share) {
    return Math.round((views * share / 100) / 100) * 100;
  }

  function aboutLabel(n) {
    return 'about ' + formatCount(n);
  }

  function aboutShareViews(period, shareKey) {
    var views = readCount(period && period.views);
    var share = readCount(period && period[shareKey]);
    if (views.state !== 'value' || share.state !== 'value') return { pending: true };
    return { text: aboutLabel(aboutCount(views.value, share.value)) };
  }

  function aboutViewsToken(period) {
    return aboutShareViews(period, 'viewsShareNonFollowers');
  }

  function shareToken(value) {
    var reading = readCount(value);
    if (reading.state === 'value') return { text: formatShare(reading.value) };
    if (reading.state === 'invalid') return { text: reading.message };
    return { pending: true };
  }

  function signedShareToken(value) {
    if (typeof value !== 'number' || !isFinite(value)) return { pending: true };
    var abs = formatShare(Math.abs(value));
    return { text: (value < 0 ? '\u2212' : '+') + abs };
  }

  function countToken(reading) {
    if (reading.state === 'value') return { text: formatCount(reading.value) };
    if (reading.state === 'invalid') return { text: reading.message };
    return { pending: true };
  }

  function textOrPending(value) {
    if (isBlank(value)) return { pending: true };
    return { text: String(value) };
  }

  function appendRich(parent, template, data, change) {
    var str = template == null ? '' : String(template);
    var re = new RegExp(TOKEN.source, 'g');
    var last = 0;
    var match;
    while ((match = re.exec(str))) {
      if (match.index > last) {
        parent.appendChild(document.createTextNode(str.slice(last, match.index)));
      }
      var token = tokenResult(match[1], data, change);
      if (token.pending) parent.appendChild(el('span', 'pending', 'Pending'));
      else parent.appendChild(document.createTextNode(token.text));
      last = match.index + match[0].length;
    }
    if (last < str.length) parent.appendChild(document.createTextNode(str.slice(last)));
  }

  function appendDraft(parent, text) {
    var p = el('p', 'draft');
    p.appendChild(el('span', 'draft__tag', 'For Brian \u2014 replace before you send this'));
    p.appendChild(el('span', 'draft__body', String(text).trim()));
    parent.appendChild(p);
  }

  function appendCopy(parent, text, data, change) {
    if (isBlank(text)) return;
    if (isDraft(text)) {
      appendDraft(parent, text);
      return;
    }
    var p = el('p');
    appendRich(p, text, data, change);
    parent.appendChild(p);
  }

  function fillChange(node, change) {
    if (change.kind === 'pending') {
      node.appendChild(el('span', 'pending', 'Pending'));
      return;
    }
    if (change.kind === 'undefined') {
      node.textContent = change.sentence;
      return;
    }
    if (change.kind === 'flat') {
      node.appendChild(el('strong', null, 'No change'));
      node.appendChild(document.createTextNode(' from the posting period.'));
      return;
    }
    node.appendChild(document.createTextNode(change.kind === 'up' ? 'Up ' : 'Down '));
    node.appendChild(el('strong', null, change.pctText));
    node.appendChild(document.createTextNode(' from the posting period.'));
  }

  function periodColumn(period, described) {
    var col = el('span', 'pair__col');
    var reading = readCount(period && period.views);
    var label = el('span', 'pair__label', isBlank(period && period.label) ? described : period.label);
    col.appendChild(label);

    var num = el('span', 'num');
    num.appendChild(countNode(reading));
    col.appendChild(num);

    var unit = 'Views';
    if (period && !isBlank(period.span)) unit += ' \u00b7 ' + String(period.span).trim();
    col.appendChild(el('span', 'pair__unit', unit));

    var dates = el('span', 'pair__dates');
    var range = rangeText(period);
    if (range) {
      dates.textContent = range;
    } else {
      dates.appendChild(el('span', 'pair__key', 'Dates'));
      dates.appendChild(el('span', 'pending', 'Pending'));
    }
    col.appendChild(dates);
    col.appendChild(columnBar(period));
    col._bar = col.lastChild;
    return col;
  }

  function columnBar(period) {
    var reading = readCount(period && period.views);
    var name = isBlank(period && period.label) ? 'Views' : period.label;
    var row = el('div', 'bar bar--under');
    if (reading.state === 'value') {
      var track = el('div', 'track');
      var fill = el('span', 'fill');
      fill.style.setProperty('--w', '0%');
      track.appendChild(fill);
      row.appendChild(track);
      row._fill = fill;
      row._value = reading.value;
      row.setAttribute('role', 'img');
      row.setAttribute('aria-label', name + ': ' + formatCount(reading.value) + ' views.');
    } else {
      row.appendChild(el('div', 'track is-pending'));
      row.setAttribute('role', 'img');
      row.setAttribute('aria-label', name + ': pending, no bar drawn.');
    }
    return row;
  }

  function barRow(period) {
    var reading = readCount(period && period.views);
    var row = el('div', 'bar');
    var meta = el('div', 'bar__meta');
    meta.appendChild(el('span', 'bar__label', isBlank(period && period.label) ? 'Views' : period.label));
    var value = el('span', 'bar__value');
    value.appendChild(countNode(reading));
    meta.appendChild(value);
    row.appendChild(meta);

    if (reading.state === 'value') {
      var track = el('div', 'track');
      var fill = el('span', 'fill');
      fill.style.setProperty('--w', '0%');
      track.appendChild(fill);
      row.appendChild(track);
      row._fill = fill;
      row._value = reading.value;
    } else if (reading.state === 'invalid') {
      row.appendChild(el('div', 'track is-pending'));
    } else {
      /* Full-width dashed track. No fill, so a missing total is not drawn as zero. */
      row.appendChild(el('div', 'track is-pending'));
    }
    return row;
  }

  function chartLabel(rows) {
    return rows.map(function (row) {
      var reading = readCount(row.period && row.period.views);
      var name = isBlank(row.period && row.period.label) ? 'Views' : row.period.label;
      if (reading.state === 'value') return name + ': ' + formatCount(reading.value) + ' views';
      if (reading.state === 'invalid') return name + ': not a usable number, no bar drawn';
      return name + ': pending, no bar drawn';
    }).join('. ');
  }

  function metricValue(reading) {
    var node = el('p', 'metric__value');
    node.appendChild(countNode(reading));
    return node;
  }

  function topPosts(list) {
    var usable = [];
    (list || []).forEach(function (item) {
      if (!item || typeof item !== 'object') return;
      var labelBlank = isBlank(item.label);
      var views = readCount(item.views);
      var viewsLabel = isBlank(item.viewsLabel) ? '' : String(item.viewsLabel).trim();
      if (labelBlank && views.state === 'pending' && !viewsLabel) return;
      usable.push({
        label: labelBlank ? null : String(item.label).trim(),
        date: isBlank(item.date) ? '' : String(item.date).trim(),
        views: views,
        viewsLabel: viewsLabel
      });
    });
    return usable;
  }

  function formatShare(n) {
    var rounded = Math.round(n * 10) / 10;
    var digits = Math.round(Math.abs(rounded) * 10) % 10 === 0
      ? String(Math.round(rounded))
      : rounded.toFixed(1);
    return digits + '%';
  }

  function splitShare(a, b) {
    if (!a || !b || a.state !== 'value' || b.state !== 'value') return { kind: 'pending' };
    var sum = a.value + b.value;
    if (sum === 0) return { kind: 'undefined' };
    return {
      kind: 'ready',
      aPct: (a.value / sum) * 100,
      bPct: (b.value / sum) * 100
    };
  }

  function windowName(period, fallback) {
    return isBlank(period && period.label) ? fallback : period.label;
  }

  function sideLine(name, reading, pctText) {
    var row = el('div', 'reach__line');
    row.appendChild(el('span', 'reach__name', name));
    var num = el('span', 'reach__num');
    num.appendChild(countNode(reading));
    if (pctText) num.appendChild(el('span', 'reach__pct', pctText));
    row.appendChild(num);
    return row;
  }

  function splitBar(share, label) {
    if (share && share.kind === 'undefined') {
      var empty = el('div', 'track');
      empty.setAttribute('role', 'img');
      empty.setAttribute('aria-label', label);
      return empty;
    }
    if (!share || share.kind !== 'ready') {
      var pending = el('div', 'track is-pending');
      pending.setAttribute('role', 'img');
      pending.setAttribute('aria-label', label + '. Pending, no bar drawn.');
      return pending;
    }
    var bar = el('div', 'split');
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', label);
    var a = el('span', 'split__a');
    var b = el('span', 'split__b');
    a.style.setProperty('--w', share.aPct + '%');
    b.style.setProperty('--w', share.bPct + '%');
    bar.appendChild(a);
    bar.appendChild(b);
    return bar;
  }

  function changeLine(label, before, after) {
    var wrap = el('p', 'change reach__change');
    wrap.appendChild(el('span', 'change__label', label));
    var value = el('span', 'change__value');
    fillChange(value, changeBetween(before, after));
    wrap.appendChild(value);
    return wrap;
  }

  function reachColumn(period, fallback, lines, bar, barLabel) {
    var col = el('div', 'reach__col');
    col.appendChild(el('h4', 'reach__window', windowName(period, fallback)));
    lines.forEach(function (line) { col.appendChild(line); });
    col.appendChild(splitBar(bar, windowName(period, fallback) + '. ' + barLabel));
    return col;
  }

  function resolvedAverage(period) {
    /* This window only. Never the other window's views or posts. */
    var explicit = readCount(period && period.avgViewsPerPost);
    if (explicit.state === 'value') return { state: 'value', value: explicit.value, source: 'entered' };
    if (explicit.state === 'invalid') return explicit;
    if (period && period.averageFromWindowTotal === false) return { state: 'pending' };
    var posts = readCount(period && period.posts);
    var views = readCount(period && period.views);
    if (posts.state === 'value' && views.state === 'value') {
      if (posts.value === 0) {
        return { state: 'invalid', message: 'Average is not defined when the post count is zero.' };
      }
      return { state: 'value', value: views.value / posts.value, source: 'computed' };
    }
    return { state: 'pending' };
  }

  function renderReach(data, change) {
    var copy = data.reach || {};
    var metrics = data.metrics || {};
    var posting = data.postingPeriod || {};
    var halt = data.postHalt || {};
    var section = el('section', 'block wrap');
    section.id = 'reach';
    section.appendChild(el('p', 'eyebrow', isBlank(copy.kicker) ? 'Reach' : copy.kicker));
    var title = el('h2', 'section-title');
    appendUnbroken(title, isBlank(copy.title) ? 'Followers vs non\u2011followers' : copy.title, /non[-\u2011]followers/ig);
    title.id = 'reach-heading';
    section.setAttribute('aria-labelledby', 'reach-heading');
    section.appendChild(title);
    if (!isBlank(copy.dek)) {
      var dek = el('p', 'dek');
      dek.style.marginTop = '22px';
      dek.textContent = copy.dek;
      section.appendChild(dek);
    }

    section.appendChild(renderAudience(posting, halt, copy, data, change));
    section.appendChild(renderFollowers(metrics, posting, halt));
    section.appendChild(renderFormats(posting, halt, data));
    section.appendChild(renderExtras(posting, halt, data));
    section.appendChild(renderWindowPosts(posting, halt));
    return section;
  }

  function audienceBasis(period) {
    var followers = readCount(period.viewsFromFollowers);
    var nonFollowers = readCount(period.viewsFromNonFollowers);
    var followerShare = readCount(period.viewsShareFollowers);
    var nonShare = readCount(period.viewsShareNonFollowers);
    if (followers.state === 'value' && nonFollowers.state === 'value' && followers.value > 0) {
      return {
        follower: followers.value,
        nonFollower: nonFollowers.value,
        followerShare: followerShare.state === 'value' ? followerShare.value : (followers.value / (followers.value + nonFollowers.value)) * 100,
        nonShare: nonShare.state === 'value' ? nonShare.value : (nonFollowers.value / (followers.value + nonFollowers.value)) * 100,
        counts: true
      };
    }
    if (followerShare.state === 'value' && nonShare.state === 'value' && followerShare.value > 0) {
      return {
        follower: followerShare.value,
        nonFollower: nonShare.value,
        followerShare: followerShare.value,
        nonShare: nonShare.value,
        counts: false
      };
    }
    return null;
  }

  function formatRatio(nonFollower, follower) {
    var ratio = nonFollower / follower;
    return (Math.round(ratio * 100) / 100).toFixed(2) + ' : 1';
  }

  function rawRatio(basis) {
    if (!basis || !basis.follower) return null;
    return basis.nonFollower / basis.follower;
  }

  function renderAudience(posting, halt, copy, data, change) {
    var block = el('article', 'reach-block ratio');
    var nonFollowerViews = pairedViewText(
      viewFigure(posting, 'viewsFromNonFollowers', 'viewsShareNonFollowers'),
      viewFigure(halt, 'viewsFromNonFollowers', 'viewsShareNonFollowers')
    );
    var pair = el('div', 'donuts');
    pair.appendChild(donutColumn(posting, 'Chalant', nonFollowerViews.left));
    pair.appendChild(donutColumn(halt, 'Nativz', nonFollowerViews.right));
    block.appendChild(pair);
    if (!isBlank(copy.ratioCaption)) block.appendChild(el('p', 'ratio__caption', copy.ratioCaption));
    var nonFollowerDrop = halt.instagramNonFollowerChange;
    if (typeof nonFollowerDrop === 'number' && isFinite(nonFollowerDrop)) {
      var drop = el('p', 'change__value statline');
      drop.appendChild(document.createTextNode('Views from non-followers dropped '));
      drop.appendChild(el('strong', null, formatShare(Math.abs(nonFollowerDrop))));
      drop.appendChild(document.createTextNode(' under Nativz, and the ratio fell '));
      drop.appendChild(el('strong', null, isBlank(copy.ratioFell) ? '47%' : copy.ratioFell));
      drop.appendChild(document.createTextNode('.'));
      block.appendChild(drop);
    }
    if (!isBlank(copy.callout)) {
      var quote = el('blockquote', 'pull');
      if (!isBlank(copy.calloutLabel)) quote.appendChild(el('span', 'pull__label', copy.calloutLabel));
      var line = el('p', 'pull__text');
      appendRich(line, copy.callout, data || {}, change || { kind: 'pending' });
      quote.appendChild(line);
      block.appendChild(quote);
    }
    return block;
  }

  function shareStop(n) {
    return formatShare(n).replace('%', '');
  }

  function followerShareViews(period) {
    var count = readCount(period && period.viewsFromFollowers);
    if (count.state === 'value') return kLabelTenths(count.value);
    var views = readCount(period && period.views);
    var share = readCount(period && period.viewsShareFollowers);
    if (views.state !== 'value' || share.state !== 'value') return '';
    return kLabel(views.value * share.value / 100);
  }

  function donutColumn(period, who, nonFollowerViews) {
    var col = el('div', 'donut');
    col.appendChild(el('h4', 'donut__who', who));
    var basis = audienceBasis(period);
    var ring = el('div', 'donut__ring');
    var ratio = el('span', 'donut__ratio');
    if (!basis) {
      ring.classList.add('is-pending');
      ratio.appendChild(el('span', 'pending', 'Pending'));
    } else {
      var stop = shareStop(basis.followerShare);
      ring.style.background = 'conic-gradient(#555 0 ' + stop + '%, #E8C90A ' + stop + '% 100%)';
      ring.setAttribute('role', 'img');
      ring.setAttribute('aria-label', who + '. ' + formatRatio(basis.nonFollower, basis.follower) + '. Non-followers ' + formatShare(basis.nonShare) + ', followers ' + formatShare(basis.followerShare) + '.');
      ratio.textContent = formatRatio(basis.nonFollower, basis.follower);
    }
    var hole = el('span', 'donut__hole');
    hole.appendChild(ratio);
    ring.appendChild(hole);
    col.appendChild(ring);
    if (!basis) return col;
    var key = el('div', 'donut__key');
    key.appendChild(donutKey('non', 'Non-followers ' + formatShare(basis.nonShare), nonFollowerViews));
    key.appendChild(donutKey('fol', 'Followers ' + formatShare(basis.followerShare), followerShareViews(period)));
    col.appendChild(key);
    return col;
  }

  function donutKey(kind, label, views) {
    var item = el('div', 'donut__item');
    item.appendChild(el('span', 'donut__swatch donut__swatch--' + kind));
    var copy = el('span', 'donut__copy');
    copy.appendChild(el('span', 'donut__label', label));
    if (views) copy.appendChild(el('span', 'donut__views', views + ' views'));
    item.appendChild(copy);
    return item;
  }

  function ratioColumn(period, fallback, benchmark, nonFollowerViews, followerViews) {
    var col = el('div', 'ratio__col');
    var basis = audienceBasis(period);
    var figure = el('p', 'ratio__figure');
    var ratio = rawRatio(basis);
    var num = el('span', 'ratio__num');
    if (!basis) num.appendChild(el('span', 'pending', 'Pending'));
    else num.textContent = formatRatio(basis.nonFollower, basis.follower);
    figure.appendChild(num);
    figure.appendChild(el('span', 'ratio__unit', 'non\u2011followers to followers'));
    col.appendChild(figure);
    col.appendChild(el('h4', 'reach__window', windowName(period, fallback)));
    if (!basis || ratio == null) {
      col.appendChild(ratioScaleBar(null, windowName(period, fallback) + '. Ratio pending, no bar drawn.'));
      return col;
    }
    /* Width is this window's ratio divided by the posting window's ratio. */
    var width = benchmark && benchmark > 0 ? (ratio / benchmark) * 100 : 100;
    var name = windowName(period, fallback);
    col.appendChild(ratioScaleBar(width, name + '. Non-follower ratio drawn at ' + (Math.round(width * 10) / 10) + '% of the posting period.'));
    col.appendChild(shareLine('Non-followers', { state: 'value', value: basis.nonShare }));
    col.appendChild(shareLine('Followers', { state: 'value', value: basis.followerShare }));
    col.appendChild(viewCountLine('Non-follower views', nonFollowerViews));
    col.appendChild(viewCountLine('Follower views', followerViews));
    return col;
  }

  function ratioScaleBar(widthPct, label) {
    var track = el('div', 'track ratio__scale');
    track.setAttribute('role', 'img');
    track.setAttribute('aria-label', label);
    if (widthPct == null || !isFinite(widthPct)) {
      track.classList.add('is-pending');
      return track;
    }
    var fill = el('span', 'fill');
    fill.style.setProperty('--w', widthPct + '%');
    track.appendChild(fill);
    return track;
  }

  function viewFigure(period, countKey, shareKey) {
    var count = readCount(period && period[countKey]);
    if (count.state === 'value') return { kind: 'exact', value: count.value };
    var views = readCount(period && period.views);
    var share = readCount(period && period[shareKey]);
    if (views.state === 'value' && share.state === 'value') {
      return { kind: 'derived', value: views.value * share.value / 100 };
    }
    return { kind: 'pending' };
  }

  function kLabel(n) {
    return Math.round(n / 1000) + 'K';
  }

  function kLabelTenths(n) {
    var tenths = Math.round(n / 100) / 10;
    var whole = Math.round(tenths * 10) % 10 === 0;
    return (whole ? String(Math.round(tenths)) : tenths.toFixed(1)) + 'K';
  }

  /* A derived side sets the format for the whole pair, so neither side looks more exact.
     An exact count keeps a tenth when it is not a round thousand, so 15,476 reads 15.5K. */
  function pairedViewText(a, b) {
    var useK = a.kind === 'derived' || b.kind === 'derived';
    function text(fig) {
      if (fig.kind === 'pending') return '';
      if (!useK) return formatCount(fig.value);
      return fig.kind === 'exact' ? kLabelTenths(fig.value) : kLabel(fig.value);
    }
    return { left: text(a), right: text(b) };
  }

  function viewCountLine(label, text) {
    if (!text) return sideLine(label, { state: 'pending' }, '');
    var row = el('div', 'reach__line');
    row.appendChild(el('span', 'reach__name', label));
    row.appendChild(el('span', 'reach__num', text));
    return row;
  }

  function instagramCompare(period) {
    var non = period.instagramNonFollowerChange;
    var fol = period.instagramFollowerChange;
    var note = el('p', 'reach__computed');
    if (typeof non !== 'number' && typeof fol !== 'number') return note;
    note.appendChild(document.createTextNode('Instagram\u2019s comparison to the prior 30 days. '));
    if (typeof non === 'number') {
      note.appendChild(document.createTextNode('Non-followers ' + signedShareToken(non).text + '. '));
    }
    if (typeof fol === 'number') {
      note.appendChild(document.createTextNode('Followers ' + signedShareToken(fol).text + '.'));
    }
    return note;
  }

  function renderSplit(posting, halt, spec, data, change) {
    var block = el('article', 'reach-block');
    block.appendChild(el('h3', null, spec.title));
    block.appendChild(el('p', 'reach__note', spec.note));
    var pair = el('div', 'reach__pair');
    pair.appendChild(splitColumn(posting, 'While posting', spec));
    pair.appendChild(splitColumn(halt, 'When Nativz took over', spec));
    block.appendChild(pair);
    var changes = el('div', 'reach__changes');
    changes.appendChild(changeLineFor(spec, 'a', posting, halt));
    changes.appendChild(changeLineFor(spec, 'b', posting, halt));
    block.appendChild(changes);
    if (!isBlank(spec.callout)) {
      var quote = el('blockquote', 'pull');
      if (!isBlank(spec.calloutLabel)) quote.appendChild(el('span', 'pull__label', spec.calloutLabel));
      var line = el('p', 'pull__text');
      appendRich(line, spec.callout, data || {}, change || { kind: 'pending' });
      quote.appendChild(line);
      block.appendChild(quote);
    }
    return block;
  }

  function sideMode(period, spec, side) {
    var countKey = side === 'a' ? spec.aKey : spec.bKey;
    var shareKey = side === 'a' ? spec.aShareKey : spec.bShareKey;
    var count = readCount(period[countKey]);
    var share = shareKey ? readCount(period[shareKey]) : { state: 'pending' };
    if (count.state === 'value') return { mode: 'count', reading: count };
    if (share.state === 'value') return { mode: 'share', reading: share };
    if (count.state === 'invalid') return { mode: 'invalid', reading: count };
    if (share.state === 'invalid') return { mode: 'invalid', reading: share };
    return { mode: 'pending', reading: { state: 'pending' } };
  }

  function changeLineFor(spec, side, posting, halt) {
    var label = side === 'a' ? spec.aLabel : spec.bLabel;
    var left = sideMode(posting, spec, side);
    var right = sideMode(halt, spec, side);
    var wrap = el('p', 'change reach__change');
    wrap.appendChild(el('span', 'change__label', label));
    var value = el('span', 'change__value');
    var info = { kind: 'pending' };
    if (left.mode === 'invalid' || right.mode === 'invalid') {
      info = { kind: 'undefined', sentence: 'Enter a number or null on both windows before a change can be calculated.' };
    } else if (left.mode !== 'pending' && left.mode === right.mode) {
      info = changeBetween(left.reading, right.reading);
    }
    fillChange(value, info);
    wrap.appendChild(value);
    return wrap;
  }

  function splitColumn(period, fallback, spec) {
    var aCount = readCount(period[spec.aKey]);
    var bCount = readCount(period[spec.bKey]);
    var fromCounts = splitShare(aCount, bCount);
    if (fromCounts.kind === 'ready' || fromCounts.kind === 'undefined' || aCount.state === 'value' || bCount.state === 'value') {
      var aPct = fromCounts.kind === 'ready' ? formatShare(fromCounts.aPct) : '';
      var bPct = fromCounts.kind === 'ready' ? formatShare(fromCounts.bPct) : '';
      var detail = spec.aLabel + ' ' + readingWords(aCount) + ', ' + spec.bLabel + ' ' + readingWords(bCount);
      if (fromCounts.kind === 'ready') detail += '. ' + aPct + ' and ' + bPct;
      else if (fromCounts.kind === 'undefined') detail += '. Percent is not defined when both sides are zero';
      else detail += '. No bar drawn';
      return reachColumn(period, fallback, [
        sideLine(spec.aLabel, aCount, aPct),
        sideLine(spec.bLabel, bCount, bPct)
      ], fromCounts, detail);
    }
    var aShare = spec.aShareKey ? readCount(period[spec.aShareKey]) : { state: 'pending' };
    var bShare = spec.bShareKey ? readCount(period[spec.bShareKey]) : { state: 'pending' };
    if (aShare.state === 'value' && bShare.state === 'value') {
      var sum = aShare.value + bShare.value;
      var bar = sum === 0 ? { kind: 'undefined' } : {
        kind: 'ready',
        aPct: (aShare.value / sum) * 100,
        bPct: (bShare.value / sum) * 100
      };
      var shareDetail = 'Share of views. ' + spec.aLabel + ' ' + formatShare(aShare.value) + ', ' + spec.bLabel + ' ' + formatShare(bShare.value) + '. Counts were not recorded.';
      var col = reachColumn(period, fallback, [
        shareLine(spec.aLabel, aShare),
        shareLine(spec.bLabel, bShare)
      ], bar, shareDetail);
      col.appendChild(el('p', 'reach__computed', 'Share of views. Counts were not recorded.'));
      return col;
    }
    return reachColumn(period, fallback, [
      sideLine(spec.aLabel, { state: 'pending' }, ''),
      sideLine(spec.bLabel, { state: 'pending' }, '')
    ], { kind: 'pending' }, spec.aLabel + ' pending, ' + spec.bLabel + ' pending. No bar drawn');
  }

  function shareLine(name, reading) {
    var row = el('div', 'reach__line');
    row.appendChild(el('span', 'reach__name', name));
    var num = el('span', 'reach__num');
    if (reading.state === 'value') num.textContent = formatShare(reading.value);
    else num.appendChild(countNode(reading));
    row.appendChild(num);
    return row;
  }

  function readingWords(reading) {
    if (reading.state === 'value') return formatCount(reading.value);
    if (reading.state === 'invalid') return 'not a usable number';
    return 'pending';
  }

  function renderAverage(posting, halt, metrics) {
    var block = el('article', 'reach-block');
    block.appendChild(el('h3', null, 'Average views per post'));
    var left = resolvedAverage(posting);
    var right = resolvedAverage(halt);
    var leftTypical = readCount(posting.medianViewsPerPost);
    var rightTypical = readCount(halt.medianViewsPerPost);
    if (left.state === 'value' && right.state === 'value' && leftTypical.state === 'value' && rightTypical.state === 'value') {
      block.appendChild(averageChart(left.value, right.value, leftTypical.value, rightTypical.value));
      var fewer = changeBetween(leftTypical, rightTypical);
      if (fewer.kind === 'down') {
        var line = el('p', 'change__value statline');
        line.appendChild(document.createTextNode('A typical post now gets '));
        line.appendChild(el('strong', null, fewer.pctText));
        line.appendChild(document.createTextNode(' fewer views.'));
        block.appendChild(line);
      }
      if (!isBlank(metrics.averageFrequencyNote)) {
        block.appendChild(el('p', 'reach__note', metrics.averageFrequencyNote));
      }
    } else {
      block.appendChild(el('p', 'reach__note', 'Pending'));
    }
    var legacy = readCount(metrics.avgViewsPerPost);
    if (left.state !== 'value' && right.state !== 'value' && legacy.state === 'value') {
      var note = el('p', 'reach__note');
      note.style.marginTop = '18px';
      note.appendChild(document.createTextNode('Not split by window. '));
      note.appendChild(countNode(legacy));
      block.appendChild(note);
    } else if (legacy.state === 'invalid') {
      var bad = el('p', 'reach__note');
      bad.style.marginTop = '18px';
      bad.appendChild(countNode(legacy));
      block.appendChild(bad);
    }
    return block;
  }

  function svgEl(name, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', name);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    }
    return node;
  }

  function averageChart(avgA, avgB, typA, typB) {
    var wrap = el('div', 'avg');
    wrap.setAttribute('data-chart', '');
    var legend = el('div', 'avg__legend');
    legend.appendChild(avgKey('avg', 'Average'));
    legend.appendChild(avgKey('typ', 'Typical post'));
    wrap.appendChild(legend);

    var max = Math.max(avgA, avgB, typA, typB) * 1.12;
    var top = 28;
    var base = 236;
    var x1 = 168;
    var x2 = 472;
    var vbW = 640;
    var vbH = 292;
    function yOf(v) { return base - (v / max) * (base - top); }
    var yTypA = yOf(typA);
    var yAvgA = yOf(avgA);
    var yTypB = yOf(typB);
    var yAvgB = yOf(avgB);
    function spread(first, second) {
      if (Math.abs(first - second) >= 36) return [first, second];
      var mid = (first + second) / 2;
      return first <= second ? [mid - 18, mid + 18] : [mid + 18, mid - 18];
    }
    var leftLabels = spread(yTypA, yAvgA);
    var rightLabels = spread(yTypB, yAvgB);
    function pct(n, total) { return (n / total * 100) + '%'; }

    var plot = el('div', 'avg__plot');
    var svg = svgEl('svg', {
      class: 'avg__svg',
      viewBox: '0 0 ' + vbW + ' ' + vbH,
      role: 'img',
      'aria-label': 'Typical post ' + formatCount(typA) + ' to ' + formatCount(typB) + '. Average ' + formatCount(avgA) + ' to ' + formatCount(avgB) + '.'
    });
    svg.appendChild(svgEl('line', { class: 'avg__base', x1: x1, y1: base, x2: x2, y2: base }));
    svg.appendChild(svgEl('line', { class: 'avg__line avg__line--avg', x1: x1, y1: yAvgA, x2: x2, y2: yAvgB }));
    svg.appendChild(svgEl('line', { class: 'avg__line avg__line--typ', x1: x1, y1: yTypA, x2: x2, y2: yTypB }));
    [[x1, yAvgA, 'avg'], [x2, yAvgB, 'avg'], [x1, yTypA, 'typ'], [x2, yTypB, 'typ']].forEach(function (dot) {
      svg.appendChild(svgEl('circle', { class: 'avg__dot avg__dot--' + dot[2], cx: dot[0], cy: dot[1], r: 5.5 }));
    });
    plot.appendChild(svg);
    plot.appendChild(avgTag('left', 'typ', pct(x1, vbW), pct(leftLabels[0], vbH), formatCount(typA)));
    plot.appendChild(avgTag('left', 'avg', pct(x1, vbW), pct(leftLabels[1], vbH), formatCount(avgA)));
    plot.appendChild(avgTag('right', 'typ', pct(x2, vbW), pct(rightLabels[0], vbH), formatCount(typB)));
    plot.appendChild(avgTag('right', 'avg', pct(x2, vbW), pct(rightLabels[1], vbH), formatCount(avgB)));
    plot.appendChild(avgAxis(pct(x1, vbW), 'Chalant'));
    plot.appendChild(avgAxis(pct(x2, vbW), 'Nativz'));
    wrap.appendChild(plot);
    return wrap;
  }

  function avgTag(side, kind, left, top, text) {
    var node = el('span', 'avg__tag avg__tag--' + side + ' avg__tag--' + kind, text);
    node.style.left = left;
    node.style.top = top;
    return node;
  }

  function avgAxis(left, text) {
    var node = el('span', 'avg__axis', text);
    node.style.left = left;
    return node;
  }

  function avgKey(kind, label) {
    var item = el('span', 'avg__key');
    item.appendChild(el('i', 'avg__swatch avg__swatch--' + kind));
    item.appendChild(document.createTextNode(label));
    return item;
  }

  function averageColumn(period, fallback, average, typical, benchmark) {
    var col = el('div', 'reach__col');
    var name = windowName(period, fallback);
    col.appendChild(el('h4', 'reach__window', name));
    col.appendChild(sideLine('Average views per post', average, ''));
    col.appendChild(sideLine('Typical post', typical, ''));
    if (average.source === 'computed') {
      col.appendChild(el('p', 'reach__computed', 'This window’s view total divided by this window’s post count.'));
    }
    col.appendChild(averageScaleBar(average, benchmark, name));
    if (!isBlank(period.avgNote)) col.appendChild(el('p', 'reach__computed', period.avgNote));
    return col;
  }

  function averageScaleBar(average, benchmark, name) {
    var row = el('div', 'bar bar--under');
    row.setAttribute('role', 'img');
    if (!average || average.state !== 'value' || !(benchmark > 0)) {
      row.appendChild(el('div', 'track is-pending'));
      row.setAttribute('aria-label', name + '. Average pending, no bar drawn.');
      return row;
    }
    /* Width is this window's average divided by the posting window's average. */
    var width = (average.value / benchmark) * 100;
    var track = el('div', 'track');
    var fill = el('span', 'fill');
    fill.style.setProperty('--w', width + '%');
    track.appendChild(fill);
    row.appendChild(track);
    row.setAttribute('aria-label', name + '. Average drawn at ' + (Math.round(width * 10) / 10) + '% of the posting period.');
    return row;
  }

  function renderExtras(posting, halt, data) {
    var copy = (data && data.engagement) || {};
    var rows = [
      { label: 'Unique viewers', key: 'viewers' },
      { label: 'Interactions', key: 'interactions' },
      { label: 'Interactions from non-followers', derived: 'nonFollowerInteractions' },
      { label: 'Accounts engaged', key: 'accountsEngaged' },
      { label: 'Profile visits', key: 'profileVisits' },
      { label: 'Link taps', key: 'linkTaps' }
    ];
    var block = el('article', 'reach-block');
    block.appendChild(el('h3', null, isBlank(copy.title) ? 'Engagement & Traffic' : copy.title));
    if (!isBlank(copy.note)) block.appendChild(el('p', 'reach__note', copy.note));
    block.appendChild(engagementTable(posting, halt, rows));
    return block;
  }

  function nonFollowerInteractions(period) {
    var interactions = readCount(period && period.interactions);
    var share = readCount(period && period.interactionShareNonFollowers);
    if (interactions.state !== 'value' || share.state !== 'value') return { state: 'pending' };
    return { state: 'value', value: Math.round(interactions.value * share.value / 100) };
  }

  function engagementReading(period, row) {
    if (row.derived === 'nonFollowerInteractions') return nonFollowerInteractions(period);
    return readCount(period[row.key]);
  }

  function shortChange(change) {
    if (!change || change.kind === 'pending') return 'Pending';
    if (change.kind === 'flat') return 'No change';
    if (change.kind === 'undefined') return change.sentence;
    return (change.kind === 'up' ? 'Up ' : 'Down ') + change.pctText;
  }

  function engagementTable(posting, halt, rows) {
    var table = el('div', 'engage');
    table.setAttribute('data-chart', '');
    var head = el('div', 'engage__head');
    head.appendChild(el('span', 'engage__who', 'Chalant'));
    head.appendChild(el('span', 'engage__who engage__who--right', 'Nativz'));
    table.appendChild(head);
    rows.forEach(function (row) {
      var before = engagementReading(posting, row);
      var after = engagementReading(halt, row);
      var line = el('div', 'engage__row');
      var top = el('div', 'engage__top');
      top.appendChild(el('span', 'engage__num', row.share ? (before.state === 'value' ? formatShare(before.value) : 'Pending') : (before.state === 'value' ? formatCount(before.value) : 'Pending')));
      var mid = el('span', 'engage__mid');
      mid.appendChild(el('span', 'engage__name', row.label));
      var change = row.share ? pointChange(before, after) : changeBetween(before, after);
      if (row.key === 'viewers' && (change.kind === 'up' || change.kind === 'down') && before.state === 'value' && before.value) {
        var tenths = Math.round(Math.abs((after.value - before.value) / before.value * 100) * 10) / 10;
        change = {
          kind: change.kind,
          pctText: tenths.toFixed(1) + '%',
          sentence: (change.kind === 'up' ? 'Up ' : 'Down ') + tenths.toFixed(1) + '% from the posting period.'
        };
      }
      mid.appendChild(el('span', 'engage__delta', shortChange(change)));
      top.appendChild(mid);
      top.appendChild(el('span', 'engage__num engage__num--right', row.share ? (after.state === 'value' ? formatShare(after.value) : 'Pending') : (after.state === 'value' ? formatCount(after.value) : 'Pending')));
      line.appendChild(top);
      var bars = el('div', 'engage__bars');
      var ratio = (before.state === 'value' && after.state === 'value' && before.value > 0) ? (after.value / before.value) * 100 : 0;
      bars.appendChild(engageTrack('left', before.state === 'value' ? 100 : 0));
      bars.appendChild(engageTrack('right', ratio));
      line.appendChild(bars);
      table.appendChild(line);
    });
    return table;
  }

  function engageTrack(side, widthPct) {
    var track = el('div', 'engage__track engage__track--' + side);
    var fill = el('span', 'fill engage__fill');
    fill.style.setProperty('--w', (isFinite(widthPct) ? widthPct : 0) + '%');
    track.appendChild(fill);
    return track;
  }

  function pointChange(before, after) {
    if (!before || !after || before.state !== 'value' || after.state !== 'value') return { kind: 'pending' };
    var diff = Math.round((after.value - before.value) * 10) / 10;
    if (diff === 0) return { kind: 'flat', sentence: 'No change from the posting period.' };
    var abs = Math.abs(diff);
    var digits = Math.round(abs * 10) % 10 === 0 ? String(Math.round(abs)) : abs.toFixed(1);
    return { kind: diff > 0 ? 'up' : 'down', pctText: digits + ' points' };
  }

  function extraColumn(period, fallback, rows) {
    var col = el('div', 'reach__col');
    col.appendChild(el('h4', 'reach__window', windowName(period, fallback)));
    rows.forEach(function (row) {
      var reading = readCount(period[row.key]);
      if (row.share) col.appendChild(shareLine(row.label, reading));
      else col.appendChild(sideLine(row.label, reading, ''));
    });
    return col;
  }

  function renderFormats(posting, halt, data) {
    var left = posting.viewsByFormat;
    var right = halt.viewsByFormat;
    if (!Array.isArray(left) && !Array.isArray(right)) return document.createDocumentFragment();
    var block = el('article', 'reach-block');
    block.appendChild(el('h3', null, 'Views by format'));
    block.appendChild(el('p', 'reach__note', 'Reels, stories, and posts, in the same order.'));
    var labels = formatLabels(posting, halt);
    var pair = el('div', 'reach__pair');
    pair.setAttribute('data-chart', '');
    pair.appendChild(formatColumn(posting, 'While posting', labels));
    pair.appendChild(formatColumn(halt, 'When Nativz took over', labels));
    block.appendChild(pair);
    var formatCallout = data && data.formatCallout;
    if (!isBlank(formatCallout)) {
      var quote = el('blockquote', 'pull');
      var label = data.reach && data.reach.calloutLabel;
      quote.appendChild(el('span', 'pull__label', isBlank(label) ? 'Why it matters' : label));
      quote.appendChild(el('p', 'pull__text', formatCallout));
      block.appendChild(quote);
    }
    return block;
  }

  function formatLabels(posting, halt) {
    var preferred = ['Reels', 'Stories', 'Posts', 'Live'];
    var labels = [];
    var seen = {};
    function add(name) {
      if (!name || seen[name]) return;
      seen[name] = true;
      labels.push(name);
    }
    preferred.forEach(function (name) {
      var lists = [posting.viewsByFormat, halt.viewsByFormat];
      var onBoth = lists.every(function (list) {
        return (list || []).some(function (item) { return item.label === name; });
      });
      if (onBoth) add(name);
    });
    (posting.viewsByFormat || []).forEach(function (item) {
      var onHalt = (halt.viewsByFormat || []).some(function (other) { return other.label === item.label; });
      if (onHalt) add(item.label);
    });
    return labels;
  }

  function formatColumn(period, fallback, labels) {
    var col = el('div', 'reach__col');
    col.appendChild(el('h4', 'reach__window', windowName(period, fallback)));
    var items = (labels || []).map(function (label) {
      var found = (period.viewsByFormat || []).filter(function (item) { return item.label === label; })[0];
      return found || { label: label };
    });
    if (!items.length) {
      col.appendChild(sideLine('Formats', { state: 'pending' }, ''));
      return col;
    }
    var weights = items.map(function (item) {
      if (typeof item.share === 'number') return item.share;
      if (typeof item.weight === 'number') return item.weight;
      return 0;
    });
    var sum = weights.reduce(function (total, n) { return total + (n > 0 ? n : 0); }, 0);
    if (sum > 0) {
      var bar = el('div', 'split');
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', items.map(function (item) {
        return item.label + ' ' + formatPiece(item, period.views);
      }).join(', '));
      items.forEach(function (item, i) {
        if (!(weights[i] > 0)) return;
        var seg = el('span', 'split__seg split__seg--' + i);
        var pct = (weights[i] / sum) * 100;
        seg.style.setProperty('--w', pct + '%');
        var shown = segmentPercent(item, sum);
        var pctText = shown == null ? '' : (Math.round(shown * 10) / 10).toFixed(1) + '%';
        var full = pctText ? item.label + ' ' + pctText : item.label;
        var label = el('span', 'split__label');
        label.setAttribute('data-full', full);
        label.setAttribute('data-short', pctText || item.label);
        label.textContent = full;
        seg.appendChild(label);
        bar.appendChild(seg);
      });
      col.appendChild(bar);
    }
    items.forEach(function (item, i) {
      var row = el('div', 'reach__line');
      var name = el('span', 'reach__name format__name');
      if (weights[i] > 0) name.appendChild(el('span', 'swatch swatch--' + i));
      name.appendChild(document.createTextNode(item.label));
      row.appendChild(name);
      row.appendChild(el('span', 'reach__num', formatPiece(item, period.views)));
      col.appendChild(row);
    });
    return col;
  }

  function segmentPercent(item, sumWeights) {
    if (typeof item.share === 'number') return item.share;
    if (typeof item.weight === 'number' && sumWeights > 0) return (item.weight / sumWeights) * 100;
    return null;
  }

  function formatPiece(item, views) {
    if (!isBlank(item.viewsLabel)) return String(item.viewsLabel);
    if (typeof item.share === 'number' && typeof views === 'number') {
      return kLabel(views * item.share / 100);
    }
    if (typeof item.share === 'number') return formatShare(item.share);
    return 'Pending';
  }

  function renderFollowers(metrics, posting, halt) {
    var block = el('article', 'reach-block');
    block.appendChild(el('h3', null, 'Account growth'));
    var readings = Array.isArray(metrics.followerReadings) ? metrics.followerReadings : [];
    if (readings.length) {
      var chart = followerGrowthChart(readings, metrics);
      if (chart) block.appendChild(chart);
      if (!isBlank(metrics.growthNote)) block.appendChild(el('p', 'vbar__note', metrics.growthNote));
      block.appendChild(el('h4', 'reach__sub', 'Followers'));
      readings.forEach(function (reading) {
        var count = readCount(reading.count);
        var name = !isBlank(reading.label) ? reading.label : (reading.date || 'Date');
        block.appendChild(sideLine(name, count, ''));
      });
      if (!isBlank(metrics.followersNote)) block.appendChild(el('p', 'reach__computed', metrics.followersNote));
      return block;
    }
    block.appendChild(el('p', 'reach__note', 'Followers on the account. This figure is not split by window.'));
    var followerNum = el('p', 'reach__num reach__num--solo');
    followerNum.appendChild(countNode(readCount(metrics.followers)));
    block.appendChild(followerNum);
    return block;
  }

  function growthPercent(from, to) {
    if (!(from > 0) || typeof to !== 'number') return null;
    return ((to - from) / from) * 100;
  }

  function formatGrowthPct(pct) {
    var rounded = Math.round(pct * 10) / 10;
    var body = Math.round(rounded * 10) % 10 === 0 ? String(Math.round(rounded)) : rounded.toFixed(1);
    return (rounded > 0 ? '+' : '') + body + '%';
  }

  function followerGrowthChart(readings, metrics) {
    var counts = readings.map(function (reading) { return readCount(reading.count); });
    if (counts.length < 3 || counts[0].state !== 'value' || counts[1].state !== 'value' || counts[2].state !== 'value') return null;
    var bars = Array.isArray(metrics.growthBars) ? metrics.growthBars : [];
    var spans = [
      { who: (bars[0] && bars[0].who) || 'Chalant', dates: (bars[0] && bars[0].dates) || '', from: counts[0].value, to: counts[1].value },
      { who: (bars[1] && bars[1].who) || 'Nativz', dates: (bars[1] && bars[1].dates) || '', from: counts[1].value, to: counts[2].value }
    ];
    spans.forEach(function (span) { span.pct = growthPercent(span.from, span.to); });
    if (spans[0].pct == null || spans[1].pct == null) return null;
    var shown = spans.map(function (span) { return Math.round(span.pct * 10) / 10; });
    var pair = el('div', 'vbars');
    pair.setAttribute('data-chart', '');
    pair.setAttribute('role', 'img');
    pair.setAttribute('aria-label', spans.map(function (span) {
      return span.who + ' ' + formatGrowthPct(span.pct) + ', ' + formatCount(span.from) + ' to ' + formatCount(span.to) + ' followers';
    }).join('. '));
    spans.forEach(function (span, i) {
      var col = el('div', 'vbar');
      var stage = el('div', 'vbar__stage');
      var stack = el('div', 'vbar__stack');
      stack.appendChild(el('span', 'vbar__pct', formatGrowthPct(span.pct)));
      var fill = el('span', 'vbar__fill');
      var height = shown[0] === 0 ? 0 : (shown[i] / shown[0]) * 100;
      fill.style.setProperty('--h', String(height));
      stack.appendChild(fill);
      stage.appendChild(stack);
      col.appendChild(stage);
      col.appendChild(el('p', 'vbar__who', span.who));
      if (span.dates) col.appendChild(el('p', 'vbar__dates', span.dates));
      col.appendChild(el('p', 'vbar__span', formatCount(span.from) + ' \u2192 ' + formatCount(span.to) + ' followers'));
      pair.appendChild(col);
    });
    return pair;
  }

  function growthBar(widthPct, label) {
    var row = el('div', 'bar bar--under');
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', label);
    var track = el('div', 'track');
    var fill = el('span', 'fill');
    fill.style.setProperty('--w', (isFinite(widthPct) ? widthPct : 0) + '%');
    track.appendChild(fill);
    row.appendChild(track);
    return row;
  }

  function renderWindowPosts(posting, halt) {
    var block = el('article', 'reach-block');
    block.appendChild(el('h3', null, 'Top posts'));
    var pair = el('div', 'reach__pair');
    pair.appendChild(postsColumn(posting, 'While posting'));
    pair.appendChild(postsColumn(halt, 'When Nativz took over'));
    block.appendChild(pair);
    return block;
  }

  function postsColumn(period, fallback) {
    var col = el('div', 'reach__col');
    col.appendChild(el('h4', 'reach__window', windowName(period, fallback)));
    var posts = topPosts(period.topPosts);
    if (!posts.length) {
      var pending = el('p', 'reach__num reach__num--solo');
      pending.appendChild(countNode({ state: 'pending' }));
      col.appendChild(pending);
      return col;
    }
    var list = el('ol', 'posts');
    posts.forEach(function (post) {
      var item = el('li', 'post');
      var name = el('span', 'post__label');
      if (post.date) name.appendChild(document.createTextNode(post.date + ' '));
      name.appendChild(document.createTextNode(post.label || 'Pending'));
      item.appendChild(name);
      var views = el('span', 'post__views');
      if (post.viewsLabel) views.textContent = post.viewsLabel;
      else views.appendChild(countNode(post.views));
      item.appendChild(views);
      list.appendChild(item);
    });
    col.appendChild(list);
    if (!isBlank(period.topPostsNote)) col.appendChild(el('p', 'reach__computed', period.topPostsNote));
    return col;
  }

  function renderTopPosts(metrics) {
    var block = el('article', 'reach-block');
    block.appendChild(el('h3', null, 'Top posts'));
    var posts = topPosts(metrics.topPosts);
    if (!posts.length) {
      if (metrics.topPosts != null && !Array.isArray(metrics.topPosts)) {
        block.appendChild(metricValue({
          state: 'invalid',
          message: 'topPosts should be null, or a list of label and views.'
        }));
      } else {
        var pending = el('p', 'reach__num reach__num--solo');
        pending.appendChild(countNode({ state: 'pending' }));
        block.appendChild(pending);
      }
      return block;
    }
    var list = el('ol', 'posts');
    posts.forEach(function (post) {
      var item = el('li', 'post');
      if (post.label) item.appendChild(el('span', 'post__label', post.label));
      else {
        var pendingLabel = el('span', 'post__label');
        pendingLabel.appendChild(el('span', 'pending', 'Pending'));
        item.appendChild(pendingLabel);
      }
      var views = el('span', 'post__views');
      views.appendChild(countNode(post.views));
      item.appendChild(views);
      list.appendChild(item);
    });
    block.appendChild(list);
    return block;
  }

  function render(data) {
    var change = changeInfo(data);
    var both = change.kind !== 'pending';
    var hero = data.hero || {};
    var comparison = data.comparison || {};
    var narrative = data.narrative || {};
    var main = document.getElementById('report');
    var frag = document.createDocumentFragment();

    var mast = el('header', 'mast wrap');
    var brand = el('a', 'mast__brand', isBlank(data.studio) ? 'Chalant Creative' : data.studio);
    brand.href = '../';
    mast.appendChild(brand);
    var pageTitle = el('h1', 'page-title', 'Boots & Booze Comprehensive Instagram Report');
    pageTitle.id = 'page-title';
    mast.appendChild(pageTitle);
    frag.appendChild(mast);

    var heroBlock = el('section', 'block hero wrap');
    heroBlock.setAttribute('aria-labelledby', 'compare-heading');

    var viewsTitle = el('h2', 'pair__title', 'Views, month over month');
    viewsTitle.id = 'compare-heading';
    heroBlock.appendChild(viewsTitle);

    var h1 = el('div', 'pair');
    h1.setAttribute('data-chart', '');
    var postingCol = periodColumn(data.postingPeriod, 'While posting');
    var haltCol = periodColumn(data.postHalt, 'When Nativz took over');
    h1.appendChild(postingCol);
    h1.appendChild(haltCol);
    heroBlock.appendChild(h1);

    var changeP = el('p', 'change');
    changeP.appendChild(el('span', 'change__label', 'Change'));
    var changeValue = el('span', 'change__value');
    fillChange(changeValue, change);
    changeP.appendChild(changeValue);
    heroBlock.appendChild(changeP);

    var caption = el('p', 'chart__note');
    var noteTemplate = both ? comparison.noteComplete : comparison.notePending;
    if (!isBlank(noteTemplate)) {
      appendRich(caption, noteTemplate, data, change);
      heroBlock.appendChild(caption);
    }

    var dek = el('p', 'dek');
    var dekTemplate = both ? hero.dekComplete : hero.dekPending;
    if (!isBlank(dekTemplate)) {
      appendRich(dek, dekTemplate, data, change);
      heroBlock.appendChild(dek);
    }
    frag.appendChild(heroBlock);

    var average = el('section', 'block wrap');
    average.id = 'average';
    average.appendChild(renderAverage(data.postingPeriod || {}, data.postHalt || {}, data.metrics || {}));
    frag.appendChild(average);

    frag.appendChild(renderReach(data, change));

    var notes = el('section', 'block wrap');
    var notesKicker = isBlank(narrative.kicker) ? 'Notes' : narrative.kicker;
    notes.appendChild(el('p', 'eyebrow', notesKicker));
    if (!isBlank(narrative.title)) {
      var notesTitle = el('h2', 'section-title', narrative.title);
      notesTitle.id = 'notes-heading';
      notes.setAttribute('aria-labelledby', 'notes-heading');
      notes.appendChild(notesTitle);
    } else {
      notes.setAttribute('aria-label', notesKicker);
    }
    var prose = el('div', 'prose');
    (narrative.paragraphs || []).forEach(function (paragraph) {
      appendCopy(prose, paragraph, data, change);
    });
    if (!prose.childNodes.length) {
      var emptyNotes = el('p');
      emptyNotes.style.marginTop = '28px';
      emptyNotes.appendChild(el('span', 'pending', 'Pending'));
      prose.appendChild(emptyNotes);
    }
    notes.appendChild(prose);
    frag.appendChild(notes);

    frag.appendChild(renderAhead(data, change));

    var closingParas = narrative.closing || [];
    if (closingParas.length) {
      var closing = el('section', 'block wrap');
      var thanksTitle = el('h2', 'section-title', 'Thank you');
      thanksTitle.id = 'thanks-heading';
      closing.setAttribute('aria-labelledby', 'thanks-heading');
      closing.appendChild(thanksTitle);
      var closingProse = el('div', 'prose');
      closingParas.forEach(function (paragraph) {
        appendCopy(closingProse, paragraph, data, change);
      });
      closing.appendChild(closingProse);
      frag.appendChild(closing);
    }

    var foot = el('footer', 'foot');
    var footInner = el('div', 'foot__inner');
    var footBrand = el('a', null, isBlank(data.studio) ? 'Chalant Creative' : data.studio);
    footBrand.href = '../';
    footInner.appendChild(footBrand);
    var footNote = el('p', null, 'Private report. Not listed.');
    footInner.appendChild(footNote);
    foot.appendChild(footInner);
    frag.appendChild(foot);

    if (!isBlank(data.sourceComplete)) {
      frag.appendChild(el('p', 'source wrap', data.sourceComplete));
    }

    clear(main);
    main.appendChild(frag);
    main.hidden = false;

    scaleBars(postingCol._bar, haltCol._bar);
    watchCharts(main);
    bindFormatFit(main);
  }

  function bindFormatFit(root) {
    requestAnimationFrame(function () { fitFormatLabels(root); });
    if (bindFormatFit.bound) return;
    bindFormatFit.bound = true;
    window.addEventListener('resize', function () {
      var report = document.getElementById('report');
      if (report) fitFormatLabels(report);
    });
  }

  function measureText(sample, text) {
    var cs = window.getComputedStyle(sample);
    if (!measureText.el) {
      var probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;left:-9999px;top:0;white-space:nowrap;visibility:hidden;';
      document.body.appendChild(probe);
      measureText.el = probe;
    }
    var probe = measureText.el;
    probe.style.font = cs.font;
    probe.style.letterSpacing = cs.letterSpacing;
    probe.style.fontWeight = cs.fontWeight;
    probe.textContent = text;
    return probe.getBoundingClientRect().width;
  }

  function fitFormatLabels(root) {
    root.querySelectorAll('.split__label').forEach(function (label) {
      var seg = label.parentElement;
      var bar = seg && seg.parentElement;
      var full = label.getAttribute('data-full') || '';
      var shortText = label.getAttribute('data-short') || full;
      if (!bar) return;
      var pct = parseFloat(seg.style.getPropertyValue('--w'));
      if (!isFinite(pct)) return;
      var available = bar.getBoundingClientRect().width * (pct / 100) - 10;
      if (available <= 0) return;
      label.textContent = measureText(label, full) <= available ? full : shortText;
    });
  }

  function watchCharts(root) {
    var charts = root.querySelectorAll('[data-chart]');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof IntersectionObserver !== 'function') {
      charts.forEach(function (chart) { chart.classList.add('is-in'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.4 });
    charts.forEach(function (chart) { observer.observe(chart); });
  }

  function renderAhead(data, change) {
    var ahead = data.ahead || {};
    var paragraphs = (ahead.paragraphs || []).filter(function (item) { return !isBlank(item); });
    if (!paragraphs.length && isBlank(ahead.title)) return document.createDocumentFragment();
    var section = el('section', 'block wrap');
    var title = el('h2', 'section-title', isBlank(ahead.title) ? 'What happens next' : ahead.title);
    title.id = 'ahead-heading';
    section.setAttribute('aria-labelledby', 'ahead-heading');
    section.appendChild(title);
    if (paragraphs.length) {
      var prose = el('div', 'prose');
      paragraphs.forEach(function (paragraph) {
        appendCopy(prose, paragraph, data, change);
      });
      section.appendChild(prose);
    }
    return section;
  }

  function renderClaims(data, change) {
    var claims = data.claims || {};
    var paragraphs = (claims.paragraphs || []).filter(function (item) { return !isBlank(item); });
    var hasQuestion = !isBlank(claims.question);
    if (!paragraphs.length && !hasQuestion && isBlank(claims.title)) return document.createDocumentFragment();

    var section = el('section', 'block wrap');
    var kicker = isBlank(claims.kicker) ? 'Two claims' : claims.kicker;
    section.appendChild(el('p', 'eyebrow', kicker));
    var title = el('h2', 'section-title', isBlank(claims.title) ? 'On views and revenue.' : claims.title);
    title.id = 'claims-heading';
    section.setAttribute('aria-labelledby', 'claims-heading');
    section.appendChild(title);

    if (paragraphs.length) {
      var prose = el('div', 'prose');
      paragraphs.forEach(function (paragraph) {
        appendCopy(prose, paragraph, data, change);
      });
      section.appendChild(prose);
    }

    if (hasQuestion) {
      var quote = el('blockquote', 'pull');
      if (!isBlank(claims.questionLabel)) {
        quote.appendChild(el('span', 'pull__label', claims.questionLabel));
      }
      if (isDraft(claims.question)) {
        appendDraft(quote, claims.question);
      } else {
        var line = el('p', 'pull__text');
        appendRich(line, claims.question, data, change);
        quote.appendChild(line);
      }
      section.appendChild(quote);
    }

    return section;
  }

  function scaleBars(postingBar, haltBar) {
    var rows = [postingBar, haltBar].filter(function (row) { return row && row._fill; });
    if (!rows.length) return;
    var max = 0;
    rows.forEach(function (row) {
      if (row._value > max) max = row._value;
    });
    rows.forEach(function (row) {
      var pct = max === 0 ? 0 : (row._value / max) * 100;
      row._fill.style.setProperty('--w', pct + '%');
    });
  }

  function contactLine(label, value, kind) {
    var line = el('p', 'contact__line');
    line.appendChild(el('span', 'contact__key', label));
    if (isBlank(value)) {
      line.appendChild(el('span', 'pending', 'Pending'));
      return line;
    }
    var text = String(value).trim();
    if (kind === 'email' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      var mail = el('a', null, text);
      mail.href = 'mailto:' + text;
      line.appendChild(mail);
      return line;
    }
    if (kind === 'phone' && /^[+().\-\s0-9]{7,}$/.test(text)) {
      var tel = el('a', null, text);
      tel.href = 'tel:' + text.replace(/[^\d+]/g, '');
      line.appendChild(tel);
      return line;
    }
    line.appendChild(document.createTextNode(text));
    return line;
  }

  if (!window.BBREPORT_DATA || typeof window.BBREPORT_DATA !== 'object') {
    showError('This report could not read data.js. If you just edited it, a comma or a quote is probably off. Nothing here is estimated.');
    return;
  }

  try {
    render(window.BBREPORT_DATA);
  } catch (err) {
    showError('This report could not be drawn. ' + (err && err.message ? err.message : 'Check data.js.') + ' Nothing here is estimated.');
  }
})();
