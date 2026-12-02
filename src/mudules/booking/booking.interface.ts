export type TBookingStatus = "confirmed" | "cancelled"

export interface IBooking {
    id: number
    event_id: number
    attendee_id: number
    tickets_booked: number
    total_price: string
    status: TBookingStatus
    created_at: Date
    updated_at: Date
}

export interface IUserBookingRow {
    id: number
    event_id: number
    event_title: string
    event_date: Date
    event_location: string
    tickets_booked: number
    total_price: string
    status: TBookingStatus
    created_at: Date
}
