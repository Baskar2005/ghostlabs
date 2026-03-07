package com.ghostlabs.inyn_skincare;

import com.google.gson.annotations.SerializedName;
import java.util.List;

public class AnalyzeResponse {
    @SerializedName("condition")
    private String condition;

    @SerializedName("confidence")
    private double confidence;

    @SerializedName("safe_ingredients")
    private List<String> safeIngredients;

    @SerializedName("hazardous_ingredients")
    private List<String> hazardousIngredients;

    @SerializedName("recommendations")
    private List<Recommendation> recommendations;

    @SerializedName("external")
    private ExternalInfo external;

    @SerializedName("ingredients")
    private List<String> ingredients;

    @SerializedName("compatibility_warnings")
    private List<String> compatibilityWarnings;

    public String getCondition() { return condition; }
    public double getConfidence() { return confidence; }
    public List<String> getSafeIngredients() { return safeIngredients; }
    public List<String> getHazardousIngredients() { return hazardousIngredients; }
    public List<Recommendation> getRecommendations() { return recommendations; }
    public ExternalInfo getExternal() { return external; }
    public List<String> getIngredients() { return ingredients; }
    public List<String> getCompatibilityWarnings() { return compatibilityWarnings; }
}