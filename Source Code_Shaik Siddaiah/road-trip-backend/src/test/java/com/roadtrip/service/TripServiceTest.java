package com.roadtrip.service;

import com.roadtrip.dto.trip.TripResponse;
import com.roadtrip.exception.UnauthorizedActionException;
import com.roadtrip.model.Photo;
import com.roadtrip.model.Stop;
import com.roadtrip.model.Trip;
import com.roadtrip.model.User;
import com.roadtrip.model.Visibility;
import com.roadtrip.repository.RatingRepository;
import com.roadtrip.repository.TripRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TripServiceTest {

    @Mock private TripRepository tripRepository;
    @Mock private RatingRepository ratingRepository;
    @Mock private UserService userService;
    @Mock private TagService tagService;

    @InjectMocks private TripService tripService;

    private User owner;
    private Trip privateTrip;
    private Trip publicTrip;

    @BeforeEach
    void setUp() {
        owner = new User();
        owner.setId(1L);
        owner.setName("Siddu");
        owner.setEmail("siddu@example.com");

        privateTrip = new Trip();
        privateTrip.setId(10L);
        privateTrip.setOwner(owner);
        privateTrip.setTitle("Secret Plan");
        privateTrip.setVisibility(Visibility.PRIVATE);

        publicTrip = new Trip();
        publicTrip.setId(20L);
        publicTrip.setOwner(owner);
        publicTrip.setTitle("Golden City");
        publicTrip.setVisibility(Visibility.PUBLIC);

        Stop stop = new Stop();
        stop.setId(100L);
        stop.setTrip(publicTrip);
        stop.setName("Udaipur");
        stop.setLatitude(24.5854);
        stop.setLongitude(73.7125);
        stop.setStopOrder(1);

        Photo photo = new Photo();
        photo.setId(200L);
        photo.setStop(stop);
        photo.setUrl("https://example.com/udaipur.jpg");
        stop.setPhotos(List.of(photo));
        publicTrip.setStops(List.of(stop));
    }

    @Test
    void privateTrip_hiddenFromAnonymousAndOtherUsers() {
        when(tripRepository.findById(10L)).thenReturn(Optional.of(privateTrip));

        assertThrows(UnauthorizedActionException.class, () -> tripService.getTripById(10L, null));
        assertThrows(UnauthorizedActionException.class, () -> tripService.getTripById(10L, "other@example.com"));
    }

    @Test
    void privateTrip_visibleToOwner() {
        when(tripRepository.findById(10L)).thenReturn(Optional.of(privateTrip));
        when(ratingRepository.findAverageScoreByTripId(10L)).thenReturn(null);
        when(ratingRepository.countByTripId(10L)).thenReturn(0L);

        TripResponse res = tripService.getTripById(10L, "siddu@example.com");
        assertEquals("Secret Plan", res.getTitle());
    }

    @Test
    void duplicatePublicTrip_createsPrivateCopyWithStopsAndPhotos() {
        User copier = new User();
        copier.setId(2L);
        copier.setName("Asha");
        copier.setEmail("asha@example.com");

        when(tripRepository.findById(20L)).thenReturn(Optional.of(publicTrip));
        when(userService.getByEmail("asha@example.com")).thenReturn(copier);
        when(tripRepository.save(any(Trip.class))).thenAnswer(inv -> {
            Trip t = inv.getArgument(0);
            t.setId(99L);
            return t;
        });

        TripResponse copy = tripService.duplicateTrip(20L, "asha@example.com");
        assertEquals("Golden City (Copy)", copy.getTitle());
        assertEquals(Visibility.PRIVATE, copy.getVisibility());
        assertEquals("Asha", copy.getOwnerName());
        assertEquals(1, copy.getStops().size());
        assertEquals("https://example.com/udaipur.jpg", copy.getStops().get(0).getPhotoUrls().get(0));
    }

    @Test
    void duplicatePrivateTrip_blockedForNonOwner() {
        when(tripRepository.findById(10L)).thenReturn(Optional.of(privateTrip));

        assertThrows(UnauthorizedActionException.class,
                () -> tripService.duplicateTrip(10L, "stranger@example.com"));
    }
}
