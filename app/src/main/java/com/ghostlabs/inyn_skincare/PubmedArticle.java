package com.ghostlabs.inyn_skincare;

import com.google.gson.annotations.SerializedName;

public class PubmedArticle {
    @SerializedName("title")
    private String title;

    @SerializedName("pubmedUrl")
    private String pubmedUrl;

    public String getTitle() { return title; }
    public String getPubmedUrl() { return pubmedUrl; }
}