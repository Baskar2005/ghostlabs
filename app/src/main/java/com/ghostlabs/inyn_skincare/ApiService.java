package com.ghostlabs.inyn_skincare;

import java.util.List;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.http.GET;
import retrofit2.http.Multipart;
import retrofit2.http.POST;
import retrofit2.http.Part;
import retrofit2.http.Path;

/**
 * Interface defining the API endpoints for skin analysis.
 */
public interface ApiService {

    /**
     * Uploads an image to the backend for skin condition analysis.
     * Updated to return SkinAnalysisResponse.
     */
    @Multipart
    @POST("/api/analyze-skin")
    Call<SkinAnalysisResponse> analyzeSkin(@Part MultipartBody.Part image);

    /**
     * Predicts skin condition and checks compatibility with a product.
     */
    @Multipart
    @POST("/api/predict-with-product")
    Call<SkinAnalysisResponse> predictWithProduct(
            @Part MultipartBody.Part image,
            @Part("ingredients") RequestBody ingredients
    );

    /**
     * Fetch detailed recommendations based on a specific skin condition.
     */
    @GET("/api/recommendations/{condition}")
    Call<List<Recommendation>> getRecommendations(@Path("condition") String condition);

    /**
     * Check server health status.
     */
    @GET("/api/health")
    Call<Void> checkHealth();
}