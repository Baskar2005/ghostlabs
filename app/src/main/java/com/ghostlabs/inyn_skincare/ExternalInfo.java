package com.ghostlabs.inyn_skincare;

import com.google.gson.annotations.SerializedName;
import java.util.List;

public class ExternalInfo {
    @SerializedName("pubmed_titles")
    private List<String> pubmedTitles;

    @SerializedName("pubchem_summary")
    private String pubchemSummary;

    @SerializedName("echa_links")
    private List<String> echaLinks;

    public List<String> getPubmedTitles() { return pubmedTitles; }
    public String getPubchemSummary() { return pubchemSummary; }
    public List<String> getEchaLinks() { return echaLinks; }
}