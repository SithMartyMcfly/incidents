using {API_BUSINESS_PARTNER as external} from './external/API_BUSINESS_PARTNER';

extend service ProcessorService with {
    
    entity CustomersRemote    as
        projection on external.A_BusinessPartner {
            key BusinessPartner           as ID,
                FirstName                 as firstName,
                LastName                  as lastName,
                BusinessPartnerName       as name,
                to_BusinessPartnerAddress as addresses
        };


    entity AddressesRemote   as
        projection on external.A_BusinessPartnerAddress {
            key BusinessPartner,
            key AddressID,
                to_EmailAddress as emails,
                to_PhoneNumber  as phoneNumbers
        };

    entity EmailsRemote      as
        projection on external.A_AddressEmailAddress {
            key AddressID,
            key Person,
            key EmailAddress,
                EmailAddress as email
        };

    entity PhoneNumbersRemote as
        projection on external.A_AddressPhoneNumber {
            key AddressID,
            key Person,
            key OrdinalNumber,
                PhoneNumber as phoneNumber
        };

}