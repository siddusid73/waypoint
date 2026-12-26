package com.roadtrip.service;

import com.roadtrip.dto.rating.RatingRequest;
import com.roadtrip.dto.rating.RatingSummaryResponse;
import com.roadtrip.exception.ResourceNotFoundException;
import com.roadtrip.model.Rating;
import com.roadtrip.model.Trip;
import com.roadtrip.model.User;
import com.roadtrip.repository.RatingRepository;
import com.roadtrip.repository.TripRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RatingServiceTest {

    @Mock private RatingRepository ratingRepository;
    @Mock private TripRepository tripRepository;
    @Mock private UserService userService;

    @InjectMocks private RatingService ratingService;

    private Trip trip;
    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(10L);
        user.setName("Siddu");
        user.setEmail("siddu@example.com");

        trip = new Trip();
        trip.setId(1L);
        trip.setTitle("Alaska Wilderness");
    }

    @Test
    void rateTrip_createsNewRatingWhenNoneExists() {
        when(tripRepository.findById(1L)).thenReturn(Optional.of(trip));
        when(userService.getByEmail("siddu@example.com")).thenReturn(user);
        when(ratingRepository.findByTripIdAndUserId(1L, 10L)).thenReturn(Optional.empty());
        when(ratingRepository.findAverageScoreByTripId(1L)).thenReturn(5.0);
        when(ratingRepository.countByTripId(1L)).thenReturn(1L);

        RatingRequest req = new RatingRequest();
        req.setScore(5);

        RatingSummaryResponse summary = ratingService.rateTrip(1L, req, "siddu@example.com");

        ArgumentCaptor<Rating> captor = ArgumentCaptor.forClass(Rating.class);
        verify(ratingRepository).save(captor.capture());
        assertEquals(5, captor.getValue().getScore());
        assertEquals(5.0, summary.getAverageScore());
        assertEquals(1L, summary.getNumberOfRatings());
    }

    @Test
    void rateTrip_updatesExistingRatingInsteadOfDuplicating() {
        Rating existing = new Rating();
        existing.setId(99L);
        existing.setTrip(trip);
        existing.setUser(user);
        existing.setScore(3);

        when(tripRepository.findById(1L)).thenReturn(Optional.of(trip));
        when(userService.getByEmail("siddu@example.com")).thenReturn(user);
        when(ratingRepository.findByTripIdAndUserId(1L, 10L)).thenReturn(Optional.of(existing));
        when(ratingRepository.findAverageScoreByTripId(1L)).thenReturn(4.0);
        when(ratingRepository.countByTripId(1L)).thenReturn(1L);

        RatingRequest req = new RatingRequest();
        req.setScore(4);

        RatingSummaryResponse summary = ratingService.rateTrip(1L, req, "siddu@example.com");

        assertEquals(4, existing.getScore());
        verify(ratingRepository).save(existing);
        assertEquals(4.0, summary.getAverageScore());
    }

    @Test
    void rateTrip_throwsWhenTripNotFound() {
        when(tripRepository.findById(999L)).thenReturn(Optional.empty());

        RatingRequest req = new RatingRequest();
        req.setScore(4);

        assertThrows(ResourceNotFoundException.class,
                () -> ratingService.rateTrip(999L, req, "siddu@example.com"));
        verify(ratingRepository, never()).save(any());
    }
}
