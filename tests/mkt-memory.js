/* In-memory stand-in for the marketing tables. Used by tests only. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MktMemory = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function create(seed) {
    var source = seed || {};
    var tables = {
      mkt_weekly_scorecard: (source.weeks || []).map(copy),
      mkt_ai_visibility: (source.ai || []).map(copy),
      mkt_keywords: (source.keywords || []).map(copy),
      mkt_keyword_ranks: (source.ranks || []).map(copy),
      mkt_fix_checklist: (source.fixes || []).map(copy),
      mkt_plan_checklist: (source.plan || []).map(copy),
      mkt_ai_engine_visibility: (source.engines || []).map(copy),
      mkt_google_rankings: (source.google || []).map(copy),
      mkt_gbp_reviews: (source.reviews || []).map(copy),
      crm_activity: (source.activity || []).map(copy),
      crm_companies: (source.companies || []).map(copy),
      crm_deals: (source.deals || []).map(copy),
      driven_outreach: (source.outreach || []).map(copy),
      driven_outreach_tally: (source.tally || []).map(copy),
      huddle_goals: (source.huddle || []).map(copy),
      crm_product_categories: (source.categories || []).map(copy)
    };
    var seq = 100;

    function copy(row) {
      var next = {};
      Object.keys(row || {}).forEach(function (key) { next[key] = row[key]; });
      return next;
    }

    function matches(row, filters) {
      return filters.every(function (pair) { return String(row[pair[0]]) === String(pair[1]); });
    }

    function from(name) {
      var op = { name: name, filters: [], payload: null, kind: 'select' };
      var api = {
        select: function () { return api; },
        order: function () { return api; },
        eq: function (col, val) { op.filters.push([col, val]); return api; },
        gte: function () { return api; },
        insert: function (row) { op.kind = 'insert'; op.payload = row; return api; },
        upsert: function (row) { op.kind = 'upsert'; op.payload = row; return api; },
        update: function (patch) { op.kind = 'update'; op.payload = patch; return api; },
        delete: function () { op.kind = 'delete'; return api; },
        then: function (resolve, reject) {
          return Promise.resolve().then(function () { return run(op); }).then(resolve, reject);
        }
      };
      return api;
    }

    function run(op) {
      var rows = tables[op.name];
      if (!rows) return { data: null, error: { message: 'missing ' + op.name } };
      if (op.kind === 'select') {
        return { data: rows.filter(function (row) { return matches(row, op.filters); }).map(copy), error: null };
      }
      if (op.kind === 'insert') {
        var created = copy(op.payload);
        created.id = created.id || (seq += 1);
        rows.push(created);
        return { data: [copy(created)], error: null };
      }
      if (op.kind === 'upsert') {
        var incoming = Array.isArray(op.payload) ? op.payload : [op.payload];
        var saved = incoming.map(function (row) {
          var found = null;
          if (op.name === 'mkt_ai_visibility') {
            found = rows.filter(function (item) {
              return item.checked_on === row.checked_on && item.platform === row.platform && item.question_key === row.question_key;
            })[0];
          } else if (op.name === 'mkt_keyword_ranks') {
            found = rows.filter(function (item) {
              return String(item.keyword_id) === String(row.keyword_id) && item.checked_on === row.checked_on;
            })[0];
          } else {
            found = rows.filter(function (item) { return item.week_of === row.week_of; })[0];
          }
          if (found) {
            Object.keys(row).forEach(function (key) { found[key] = row[key]; });
            return copy(found);
          }
          var createdRow = copy(row);
          createdRow.id = createdRow.id || (seq += 1);
          rows.push(createdRow);
          return copy(createdRow);
        });
        return { data: saved, error: null };
      }
      if (op.kind === 'update') {
        var hits = rows.filter(function (row) { return matches(row, op.filters); });
        hits.forEach(function (row) {
          Object.keys(op.payload).forEach(function (key) { row[key] = op.payload[key]; });
        });
        return { data: hits.map(copy), error: null };
      }
      if (op.kind === 'delete') {
        for (var i = rows.length - 1; i >= 0; i--) {
          if (matches(rows[i], op.filters)) rows.splice(i, 1);
        }
        return { data: [], error: null };
      }
      return { data: null, error: { message: 'bad op' } };
    }

    return { from: from, tables: tables };
  }

  return { create: create };
});
