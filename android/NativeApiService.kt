package org.vemana.jeevandhara

import retrofit2.Call
import retrofit2.http.*

/**
 * JeevanDhara RESTful API Endpoints Interface (Retrofit)
 *
 * Implements the 5 core modules defined in Slide 7 of the academic proposal:
 * - Module 1: Auth & Profiles (Donors & Hospitals)
 * - Module 2: Real-time Blood Stock Inventory
 * - Module 3: Search Engine & Algorithmic Execution (Slide 8)
 * - Module 4: Emergency Distress Alert Broadcast
 * - Module 5: System Auditing & Stats
 */

// Data Models
data class StatsResponse(val success: Boolean, val data: StatsData)
data class StatsData(val totalDonors: Int, val availableDonors: Int, val totalUnits: Int, val activeEmergencies: Int, val totalHospitals: Int)

data class SearchResponse(
    val success: Boolean,
    val stockExists: Boolean,
    val message: String,
    val compatibleGroups: List<String>?,
    val data: SearchData
)
data class SearchData(val hospitals: List<HospitalStockResult>, val donors: List<DonorResult>)
data class HospitalStockResult(val hospital_id: Int, val hospital_name: String, val phone: String, val city: String, val address: String, val units: Int)
data class DonorResult(val id: Int, val name: String, val phone: String, val blood_group: String, val city: String, val address: String)

data class RegisterDonorRequest(val name: String, val phone: String, val blood_group: String, val city: String, val address: String)
data class RegisterDonorResponse(val success: Boolean, val message: String, val donorId: Int, val phone: String, val demoOtp: String)

data class VerifyOtpRequest(val donorId: Int, val otp: String)
data class VerifyOtpResponse(val success: Boolean, val message: String)

data class EmergencyAlertRequest(
    val patient_name: String,
    val hospital_name: String,
    val blood_group: String,
    val units_needed: Int,
    val contact_phone: String,
    val city: String
)
data class EmergencyAlertResponse(val success: Boolean, val alertId: Int, val message: String, val matchingDonorsCount: Int)

interface JeevanDharaApi {

    @GET("/api/stats")
    fun getSystemStats(): Call<StatsResponse>

    @GET("/api/search")
    fun searchBloodStock(
        @Query("blood_group") bloodGroup: String,
        @Query("city") city: String
    ): Call<SearchResponse>

    @POST("/api/donors/register")
    fun registerDonor(@Body request: RegisterDonorRequest): Call<RegisterDonorResponse>

    @POST("/api/donors/verify-otp")
    fun verifyOtp(@Body request: VerifyOtpRequest): Call<VerifyOtpResponse>

    @POST("/api/emergency/create")
    fun raiseEmergencyAlert(@Body request: EmergencyAlertRequest): Call<EmergencyAlertResponse>
}
