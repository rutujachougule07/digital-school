import React, { useState, useEffect } from "react";

// Main component that handles both creating and viewing tickets
function CustomerSupportSystem() {
  const [activeTab, setActiveTab] = useState("create"); // "create" or "view"

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Tab Navigation */}
        <div className="bg-white shadow-sm rounded-lg mb-6">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab("create")}
              className={`flex-1 py-4 px-6 text-center font-medium transition ${
                activeTab === "create"
                  ? "border-b-2 border-blue-600 text-blue-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              Create Ticket
            </button>
            <button
              onClick={() => setActiveTab("view")}
              className={`flex-1 py-4 px-6 text-center font-medium transition ${
                activeTab === "view"
                  ? "border-b-2 border-blue-600 text-blue-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              My Tickets
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === "create" && (
          <CustomerSupport onTicketCreated={() => setActiveTab("view")} />
        )}
        {activeTab === "view" && <CustomerTickets />}
      </div>
    </div>
  );
}

// Create Ticket Component (unchanged)
function CustomerSupport({ onTicketCreated }) {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
 const [images, setImages] = useState([]); // Changed from single image to array
const [customerName, setCustomerName] = useState("");
const [customerMobile, setCustomerMobile] = useState("");

  // Helper function to decode JWT token
  const decodeToken = (token) => {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload;
    } catch (error) {     
      console.error("Error decoding token:", error);
      return null;
    }
  };

  // Upload image to Cloudinary
  // Upload multiple images to Cloudinary
  const uploadToCloudinary = async (files) => {
    const uploadedUrls = [];
    
    for (const file of files) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", "my_unsigned"); // must match your preset

      try {
        const res = await fetch(
          "https://api.cloudinary.com/v1_1/dk1kj8b8v/image/upload",
          {
            method: "POST",
            body: formData,
          }
        );
        const data = await res.json();
        if (data.secure_url) {
          uploadedUrls.push(data.secure_url);
        } else {
          console.error("Upload failed for file:", file.name);
        }
      } catch (error) {
        console.error("Error uploading to Cloudinary:", error);
      }
    }
    
    return uploadedUrls;
  };

  // Handle file selection
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setImages(prevImages => [...prevImages, ...files]);
  };

  // Remove image from selection
  const removeImage = (index) => {
    setImages(prevImages => prevImages.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const token = localStorage.getItem("accessToken");
    if (!token) {
      alert("Access token not found. Please login.");
      setLoading(false);
      return;
    }

    try {
      // Extract customerId from JWT token
      const decodedToken = decodeToken(token);
      const customerId = decodedToken?.id;

      if (!customerId) {
        throw new Error("Customer ID not found in token");
      }

      // Upload images if selected
      let imageUrls = [];
      if (images.length > 0) {
        imageUrls = await uploadToCloudinary(images);
      }

      const formData = {
        subject,
        description,
        customerId,
         customerName: customerName || undefined,   // optional
  customerMobile: customerMobile || undefined, // optional
        image: imageUrls, // This will be an array of URLs
      };

      const res = await fetch(
        "https://crm-tkxn.onrender.com/api/support-ticket",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        }
      );

      if (!res.ok) {
        throw new Error(`Failed: ${res.status} ${res.statusText}`);
      }

      await res.json();

      setMessage("Ticket created successfully ✅");
      setSubject("");
      setDescription("");
      setImages([]);

      // Auto-switch to view tickets after 2 seconds
      setTimeout(() => {
        if (onTicketCreated) onTicketCreated();
      }, 2000);
    } catch (err) {
      console.error("Error submitting ticket:", err.message || err);
      setMessage(`Error creating support ticket: ${err.message} ❌`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-white shadow-lg rounded-2xl p-6">
        <h2 className="text-2xl font-bold mb-6 text-center">
          Create Support Ticket
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Subject */}
          <div>
            <label className="block font-medium mb-1">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Brief description of your issue"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block font-medium mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows="5"
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Provide detailed information about your issue"
            ></textarea>
          </div>

          <div>
  <label className="block font-medium mb-1">Customer Name (Optional)</label>
  <input
    type="text"
    value={customerName}
    onChange={(e) => setCustomerName(e.target.value)}
    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
    placeholder="Enter customer name"
  />
</div>

{/* Customer Mobile (optional) */}
<div>
  <label className="block font-medium mb-1">Customer Mobile (Optional)</label>
  <input
    type="text"
    value={customerMobile}
    onChange={(e) => setCustomerMobile(e.target.value)}
    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
    placeholder="Enter customer mobile number"
  />
</div>



          {/* Image Upload - Multiple */}
          <div>
            <label className="block font-medium mb-1">
              Upload Images (Optional, Multiple)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              className="w-full p-2 border rounded-lg"
            />
            
            {/* Selected images preview */}
            {images.length > 0 && (
              <div className="mt-3">
                <p className="text-sm text-gray-600 mb-2">
                  Selected images ({images.length}):
                </p>
                <div className="space-y-2">
                  {images.map((image, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600 truncate">
                        {image.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="ml-2 text-red-500 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 font-medium"
          >
            {loading ? "Creating Ticket..." : "Create Support Ticket"}
          </button>
        </form>

        {/* Success / Error message */}
        {message && (
          <div
            className={`mt-4 p-3 rounded-lg text-center ${
              message.includes("✅")
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {message}
          </div>
        )}
      </div>
    </div>
  );
}


// View Tickets Component with rating functionality
function CustomerTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalPages: 1,
    totalTickets: 0
  });
  const [ratingTickets, setRatingTickets] = useState({}); // Track ratings for each ticket

  // Helper function to decode JWT token
  const decodeToken = (token) => {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload;
    } catch (error) {
      console.error("Error decoding token:", error);
      return null;
    }
  };

  // Fetch tickets for the current customer
 const fetchTickets = async (page = pagination.page) => {
  setLoading(true);
  setError("");

  const token = localStorage.getItem("accessToken");
  if (!token) {
    setError("Access token not found. Please login.");
    setLoading(false);
    return;
  }

  try {
    const decodedToken = decodeToken(token);
    const customerId = decodedToken?.id;
    if (!customerId) throw new Error("Customer ID not found in token");

    // Fetch tickets
    const res = await fetch(
      `https://crm-tkxn.onrender.com/api/support-ticket/customer/${customerId}?page=${page}&limit=${pagination.limit}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!res.ok) throw new Error(`Failed to fetch tickets: ${res.status}`);

    const data = await res.json();
    let ticketsData = data.tickets || (Array.isArray(data) ? data : []);

    // For each ticket, fetch review if exists
    const ticketsWithReviews = await Promise.all(
      ticketsData.map(async (ticket) => {
        try {
          const reviewRes = await fetch(
            `https://crm-tkxn.onrender.com/api/ticket-review/${ticket._id}`,
            {
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (reviewRes.ok) {
            const review = await reviewRes.json();
            return {
              ...ticket,
              rating: review.rating,
              comment: review.comment,
            };
          }
        } catch (err) {
          console.warn(`No review for ticket ${ticket._id}`);
        }
        return ticket;
      })
    );

    setTickets(ticketsWithReviews);

    if (data.totalPages !== undefined) {
      setPagination((prev) => ({
        ...prev,
        page,
        totalPages: data.totalPages,
        totalTickets: data.totalTickets || prev.totalTickets,
      }));
    }
  } catch (err) {
    console.error("Error fetching tickets:", err);
    setError(err.message || "Failed to fetch tickets");
  } finally {
    setLoading(false);
  }
};


  // Submit rating for a ticket
// Submit rating for a ticket
const submitRating = async (ticketId, rating, comment) => {
  const token = localStorage.getItem("accessToken");
  if (!token) {
    setError("Access token not found. Please login.");
    return;
  }

  try {
    // decode customerId from token
    const decodedToken = decodeToken(token);
    const customerId = decodedToken?.id;

    // find assignedTo from the ticket
    const ticket = tickets.find((t) => t._id === ticketId);
    const assignedTo = ticket?.assignedTo || null;

    const res = await fetch(
      "https://crm-tkxn.onrender.com/api/ticket-review",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ticketId,
          rating,
          comment,
          customerId,
          assignedTo, // include this too
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`Failed to submit review: ${res.status}`);
    }

    const review = await res.json();

    // update UI
    setTickets((prev) =>
      prev.map((t) =>
        t._id === ticketId
          ? { ...t, rating: review.rating, comment: review.comment }
          : t
      )
    );

    // Clear temporary input
    setRatingTickets((prev) => {
      const newState = { ...prev };
      delete newState[ticketId];
      return newState;
    });
  } catch (err) {
    console.error("Error submitting review:", err);
    setError(err.message || "Failed to submit review");
  }
};




  // Handle rating change
  const handleRatingChange = (ticketId, rating) => {
    setRatingTickets(prev => ({
      ...prev,
      [ticketId]: rating
    }));
  };

  useEffect(() => {
    fetchTickets(1);
  }, []);

  // Filter tickets based on status
  const filteredTickets = tickets.filter((ticket) => {
    if (filter === "all") return true;
    return ticket.status === filter;
  });

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Handle page change
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      fetchTickets(newPage);
    }
  };

  if (loading) {
    return (
      <div className="bg-white shadow-lg rounded-2xl p-8">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg text-gray-600">Loading your tickets...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-lg rounded-2xl">
      {/* Header */}
      <div className="p-6 border-b">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">My Support Tickets</h2>
          <button
            onClick={() => fetchTickets(pagination.page)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Refresh
          </button>
        </div>

        {/* Filter buttons */}
        <div className="flex flex-wrap gap-2">
          {["all", "open", "in-progress", "closed", "resolved"].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                filter === status
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {status === "all"
                ? `All (${tickets.length})`
                : `${status.charAt(0).toUpperCase() + status.slice(1)} (${
                    tickets.filter((t) => t.status === status).length
                  })`}
            </button>
          ))}
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="p-4 bg-red-100 border-l-4 border-red-500 text-red-700">
          {error}
        </div>
      )}

      {/* Tickets list */}
      <div className="p-6">
        {filteredTickets.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-6xl mb-4">🎫</div>
            <div className="text-lg mb-2">
              {filter === "all"
                ? "No support tickets found"
                : `No ${filter} tickets found`}
            </div>
            <div className="text-sm">
              {filter === "all" &&
                "Create your first support ticket to get started!"}
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {filteredTickets.map((ticket) => (
                <div
                  key={ticket._id}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-2">
                        {ticket.subject}
                      </h3>
                      <p className="text-gray-600 mb-3 leading-relaxed">
                        {ticket.description}
                      </p>

                      <div className="flex flex-wrap gap-2 mb-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          ticket.status === 'resolved' ? 'bg-green-200' :
                          ticket.status === 'closed' ? 'bg-gray-200' :
                          ticket.status === 'in-progress' ? 'bg-yellow-200' :
                          'bg-blue-200'
                        }`}>
                          {ticket.status.toUpperCase()}
                        </span>
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100">
                          Ticket ID: #{ticket._id.slice(-6)}
                        </span>
                       {ticket.rating && (
  <div className="mt-2 text-sm text-gray-700">
    <p>⭐ {ticket.rating}/5</p>
    {ticket.comment && <p className="italic">"{ticket.comment}"</p>}
  </div>
)}

                      </div>

                      <div className="text-sm text-gray-500 space-y-1">
                        <div>Created: {formatDate(ticket.createdAt)}</div>
                        {ticket.updatedAt !== ticket.createdAt && (
                          <div>Updated: {formatDate(ticket.updatedAt)}</div>
                        )}
                        {ticket.assignedTo && (
                          <div>Assigned To: {ticket.assignedTo}</div>
                        )}
                      </div>

                      {/* Rating section for closed/resolved tickets */}
                    {/* Rating section for closed/resolved tickets */}
{(ticket.status === 'closed' || ticket.status === 'resolved') && !ticket.rating && (
  <div className="mt-4 pt-4 border-t">
    <h4 className="font-medium mb-2">Rate your experience:</h4>
    <div className="flex items-center space-x-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() =>
            setRatingTickets((prev) => ({
              ...prev,
              [ticket._id]: { ...(prev[ticket._id] || {}), rating: star },
            }))
          }
          className={`text-2xl ${
            ratingTickets[ticket._id]?.rating >= star
              ? "text-yellow-400"
              : "text-gray-300"
          } hover:text-yellow-400 transition`}
        >
          ★
        </button>
      ))}
    </div>

    {/* Comment box */}
    <textarea
      placeholder="Leave a comment..."
      className="w-full mt-2 p-2 border rounded-lg text-sm"
      value={ratingTickets[ticket._id]?.comment || ""}
      onChange={(e) =>
        setRatingTickets((prev) => ({
          ...prev,
          [ticket._id]: { ...(prev[ticket._id] || {}), comment: e.target.value },
        }))
      }
    ></textarea>

    {ratingTickets[ticket._id]?.rating && (
      <button
        onClick={() =>
          submitRating(
            ticket._id,
            ratingTickets[ticket._id].rating,
            ratingTickets[ticket._id].comment
          )
        }
        className="mt-2 px-4 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
      >
        Submit Review
      </button>
    )}
  </div>
)}

                    </div>
                  </div>

                  {/* Images */}
                  {ticket.image && ticket.image.length > 0 && (
                    <div className="mt-3 pt-3 border-t">
                      <div className="text-sm text-gray-600 mb-2">
                        📎 Attachments:
                      </div>
                      <div className="flex flex-wrap gap-3">
                        {ticket.image.map((img, idx) => (
                          <a
                            key={idx}
                            href={img}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-24 h-24 border rounded overflow-hidden"
                          >
                            <img
                              src={img}
                              alt={`attachment-${idx}`}
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Pagination controls */}
            {pagination.totalPages > 1 && (
              <div className="mt-6 flex justify-center items-center space-x-4">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="px-4 py-2 bg-gray-200 rounded-lg disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                  className="px-4 py-2 bg-gray-200 rounded-lg disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default CustomerSupportSystem;