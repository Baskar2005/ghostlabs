package com.ghostlabs.inyn_skincare

import com.google.gson.annotations.SerializedName

data class ExternalData(
    @SerializedName("pubmed")
    val pubmed: List<PubmedArticle>? = null,
    
    @SerializedName("researchSummary")
    val researchSummary: String? = null
)