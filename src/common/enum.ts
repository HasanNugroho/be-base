export enum EnumUserStatus {
    active = 'active',
    suspended = 'suspended',
    pending_verification = 'pending_verification',
}

export enum EnumGender {
    male = 'male',
    female = 'female'
}

export enum EnumRoleType {
    superadmin = 'superadmin',
    owner = 'owner',
    staff = 'staff',
    customer = 'customer',
}

export enum EnumStaffRole {
    manager = 'manager',
    staff = 'staff',
    cashier = 'cashier',
}

export enum EnumAddressableType {
    users = 'users',
    merchant = 'merchant',
}

export enum EnumStatus {
    active = 'active',
    inactive = 'inactive',
}

export enum EnumTemplateType {
    otp_verification = 'otp_verification',
    welcome = 'welcome',
    password_reset = 'password_reset',
    merchant_approved = 'merchant_approved',
    merchant_rejected = 'merchant_rejected',
    order_confirmation = 'order_confirmation',
    order_status_update = 'order_status_update',
}

export enum EnumMessageChannel {
    email = 'email',
    whatsapp = 'whatsapp',
    sms = 'sms',
}

export enum EnumUnitType {
    KG = 'KG',
    PCS = 'PCS',
}