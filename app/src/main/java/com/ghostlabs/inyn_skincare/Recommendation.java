package com.ghostlabs.inyn_skincare;

import com.google.gson.annotations.SerializedName;

/**
 * Model class for cosmetic recommendations.
 */
public class Recommendation {
    @SerializedName("name")
    private String name;

    @SerializedName("description")
    private String description;

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }
}