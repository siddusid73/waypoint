package com.roadtrip.service;

import com.roadtrip.dto.comment.CommentRequest;
import com.roadtrip.exception.UnauthorizedActionException;
import com.roadtrip.model.Comment;
import com.roadtrip.model.Trip;
import com.roadtrip.model.User;
import com.roadtrip.repository.CommentRepository;
import com.roadtrip.repository.TripRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CommentServiceTest {

    @Mock private CommentRepository commentRepository;
    @Mock private TripRepository tripRepository;
    @Mock private UserService userService;

    @InjectMocks private CommentService commentService;

    private Comment comment;

    @BeforeEach
    void setUp() {
        User author = new User();
        author.setId(5L);
        author.setName("Siddu");
        author.setEmail("siddu@example.com");

        Trip trip = new Trip();
        trip.setId(1L);

        comment = new Comment();
        comment.setId(50L);
        comment.setUser(author);
        comment.setTrip(trip);
        comment.setContent("Original text");
    }

    @Test
    void updateComment_onlyAuthorAllowed() {
        when(commentRepository.findById(50L)).thenReturn(Optional.of(comment));
        CommentRequest req = new CommentRequest();
        req.setContent("Edited text");

        assertThrows(UnauthorizedActionException.class,
                () -> commentService.updateComment(1L, 50L, req, "other@example.com"));

        var updated = commentService.updateComment(1L, 50L, req, "siddu@example.com");
        assertEquals("Edited text", updated.getContent());
    }

    @Test
    void deleteComment_onlyAuthorAllowed() {
        when(commentRepository.findById(50L)).thenReturn(Optional.of(comment));

        assertThrows(UnauthorizedActionException.class,
                () -> commentService.deleteComment(1L, 50L, "other@example.com"));

        commentService.deleteComment(1L, 50L, "siddu@example.com");
        verify(commentRepository).delete(comment);
    }
}
