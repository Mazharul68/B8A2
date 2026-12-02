export interface IEvent {
    id: number
    title: string
    description: string
    category: string
    date: Date
    location: string
    total_seats: number
    available_seats: number
    price: string
    organizer_id: number
    created_at: Date
    updated_at: Date
}

export interface IEventWithOrganizerRow extends IEvent {
    organizer_name: string
    organizer_email: string
}
