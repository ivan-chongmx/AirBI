# AirBI

AirBI lets a person control a Power BI report with hand movements, their voice, or both.

## Language

**Report**:
The multi-page Power BI document that AirBI displays and controls.
_Avoid_: Dashboard (in Power BI, a dashboard is a different, single-page item)

**Gesture**:
A hand pose or hand movement that AirBI recognises. It is either a Pose or a Swipe.
_Avoid_: Action, signal

**Pose**:
A Gesture made by holding the hand in one shape, such as a closed fist.
_Avoid_: Sign, static gesture

**Swipe**:
A Gesture made by moving straight fingers sideways, with or without the rest of the hand.
_Avoid_: Wave, flick

**Phrase**:
A fixed sentence that AirBI acts on when it is the whole of what the person said, such as "next page".
_Avoid_: Voice command, keyword

**Command**:
A change AirBI makes to the Report, such as moving to the next page. A Gesture or a Phrase triggers it, and neither needs the other.
_Avoid_: Action, event
