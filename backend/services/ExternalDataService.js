
/**
 * External Data Service
 * ========================================
 * Helper functions to query PubMed, PubChem, and ECHA APIs
 * and cache results in MongoDB if desired.
 *
 * This module exposes async methods that can be used by controllers
 * to fetch additional information about chemicals, ingredients, or
 * conditions.
 *
 * NOTE: you'll need API keys and/or understand the query formats for
 * each external service. The functions below are placeholders you can
 * fill in with real HTTP requests.
 */

const axios = require('axios');

// Base URLs (could be moved to .env)
const PUBMED_SEARCH = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi';
const PUBMED_SUMMARY = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi';
const PUBCHEM_BASE = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug';
const ECHA_BASE = 'https://echa.europa.eu/registry';

// caching models
const PubMedBenefit = require('../models/PubMedBenefit');

/**
 * Search PubMed for articles related to the given query.
 * Returns first few PubMed IDs or summaries.
 */
async function searchPubMed(query, maxResults = 5) {
  // first check cache
  const existing = await PubMedBenefit.find({ ingredientName: new RegExp(query, 'i') }).limit(maxResults);
  if (existing && existing.length > 0) {
    return existing;
  }

  try {
    // use NCBI esearch to get PMIDs
    const params = new URLSearchParams({
      db: 'pubmed',
      term: query,
      retmode: 'json',
      retmax: maxResults.toString()
    });
    const { data } = await axios.get(`${PUBMED_SEARCH}?${params.toString()}`);
    const ids = data.esearchresult.idlist || [];
    if (ids.length === 0) return [];

    // fetch summaries
    const summaryParams = new URLSearchParams({
      db: 'pubmed',
      id: ids.join(','),
      retmode: 'json'
    });
    const sumResp = await axios.get(`${PUBMED_SUMMARY}?${summaryParams.toString()}`);
    const summaries = sumResp.data.result || {};

    // convert into array and store some in DB
    const articles = [];
    ids.forEach((pmid) => {
      const item = summaries[pmid];
      if (item) {
        const article = {
          ingredientName: query,
          pubmedId: pmid,
          pubmedUrl: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
          title: item.title,
          journal: item.fulljournalname,
          publicationDate: item.pubdate ? new Date(item.pubdate) : null,
          authors: item.authors ? item.authors.map(a => a.name) : [],
          abstract: item.summary || ''
        };
        articles.push(article);
      }
    });

    // bulk insert into cache
    if (articles.length > 0) {
      await PubMedBenefit.insertMany(articles, { ordered: false }).catch(e=>{});
    }
    return articles;
  } catch (err) {
    console.warn('PubMed search failed:', err.message);
    return null;
  }
}

/**
 * Fetch chemical information from PubChem by name or CID.
 */
async function fetchPubChemCompound(nameOrCid) {
  try {
    // first try lookup by name
    const url = `${PUBCHEM_BASE}/compound/name/${encodeURIComponent(nameOrCid)}/JSON`;
    const res = await axios.get(url);
    return res.data;
  } catch (err) {
    console.warn('PubChem fetch failed:', err.message);
    return null;
  }
}

/**
 * Query ECHA for hazard classification of a substance.
 * Requires ECHA API understanding; this is simply a stub.
 */
async function fetchECHAData(substanceName) {
  try {
    // ECHA does not offer a public JSON API without registration; this is a placeholder.
    // For demo we will search the registry page and return link.
    const searchUrl = `${ECHA_BASE}/search/?search_text=${encodeURIComponent(substanceName)}`;
    return { url: searchUrl };
  } catch (err) {
    console.warn('ECHA fetch failed:', err.message);
    return null;
  }
}

module.exports = {
  searchPubMed,
  fetchPubChemCompound,
  fetchECHAData
};
