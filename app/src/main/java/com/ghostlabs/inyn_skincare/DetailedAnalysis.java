package com.ghostlabs.inyn_skincare;

import com.google.gson.annotations.SerializedName;
import java.util.List;

public class DetailedAnalysis {
    @SerializedName("description")
    private String description;

    @SerializedName("causes")
    private List<String> causes;

    @SerializedName("severity")
    private String severity;

    @SerializedName("recommendations")
    private List<String> recommendations;

    @SerializedName("prevention")
    private List<String> prevention;

    @SerializedName("treatments")
    private List<String> treatments;

    public String getDescription() { return description; }
    public List<String> getCauses() { return causes; }
    public String getSeverity() { return severity; }
    public List<String> getRecommendations() { return recommendations; }
    public List<String> getPrevention() { return prevention; }
    public List<String> getTreatments() { return treatments; }
}